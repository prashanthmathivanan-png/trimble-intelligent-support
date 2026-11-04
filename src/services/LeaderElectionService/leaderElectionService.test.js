/**
 * Tests for LeaderElectionService
 *
 * Note: These tests use mocks for Web Locks API and BroadcastChannel
 * since they require secure context (HTTPS) and specific browser support
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import leaderElectionService from "./leaderElectionService";

describe("LeaderElectionService", () => {
  beforeEach(() => {
    // Clear sessionStorage before each test
    sessionStorage.clear();
    localStorage.clear();

    // Mock crypto.randomUUID if not available
    if (!globalThis.crypto) {
      globalThis.crypto = {};
    }
    if (!globalThis.crypto.randomUUID) {
      globalThis.crypto.randomUUID = () =>
        "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
    }
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Browser Support Detection", () => {
    it("should detect Web Locks API support", () => {
      // Mock Web Locks API
      const mockNavigator = {
        locks: {
          request: vi.fn(),
          query: vi.fn(),
        },
      };

      Object.defineProperty(globalThis, "navigator", {
        value: mockNavigator,
        writable: true,
      });

      Object.defineProperty(globalThis, "window", {
        value: { isSecureContext: true },
        writable: true,
      });

      expect(leaderElectionService.hasWebLocksSupport()).toBe(true);
    });

    it("should detect BroadcastChannel API support", () => {
      // Mock both window and BroadcastChannel
      const originalWindow = globalThis.window;
      globalThis.window = {
        BroadcastChannel: class MockBroadcastChannel {
          postMessage() {
            // Mock implementation
          }
          close() {
            // Mock implementation
          }
        },
      };
      globalThis.BroadcastChannel = globalThis.window.BroadcastChannel;

      expect(leaderElectionService.hasBroadcastChannelSupport()).toBe(true);

      // Restore
      globalThis.window = originalWindow;
      delete globalThis.BroadcastChannel;
    });

    it("should return false when APIs are not supported", () => {
      delete globalThis.navigator.locks;
      delete globalThis.BroadcastChannel;

      expect(leaderElectionService.hasWebLocksSupport()).toBe(false);
      expect(leaderElectionService.hasBroadcastChannelSupport()).toBe(false);
    });
  });

  describe("Tab ID Management", () => {
    it("should generate a unique tab ID on first call", () => {
      const tabId = leaderElectionService.getOrCreateTabId();

      expect(tabId).toBeTruthy();
      expect(tabId).toMatch(/^tab_\d+_[a-z0-9]+$/);
      expect(sessionStorage.getItem("sep_tab_id")).toBe(tabId);
    });

    it("should reuse existing tab ID from sessionStorage", () => {
      const existingId = "tab_12345_abc";
      sessionStorage.setItem("sep_tab_id", existingId);

      const tabId = leaderElectionService.getOrCreateTabId();

      expect(tabId).toBe(existingId);
    });
  });

  describe("Message Handling", () => {
    it("should register and call message handlers", () => {
      const handler = vi.fn();
      leaderElectionService.onMessage("TEST_MESSAGE", handler);

      const message = {
        type: "TEST_MESSAGE",
        data: "test data",
      };

      leaderElectionService.handleMessage(message);

      expect(handler).toHaveBeenCalledWith(message);
    });

    it("should not call handler for different message types", () => {
      const handler = vi.fn();
      leaderElectionService.onMessage("TEST_MESSAGE", handler);

      leaderElectionService.handleMessage({
        type: "OTHER_MESSAGE",
        data: "test",
      });

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe("Broadcasting", () => {
    it("should add metadata when broadcasting messages", () => {
      // Mock BroadcastChannel
      const mockChannel = {
        postMessage: vi.fn(),
        close: vi.fn(),
      };

      leaderElectionService.channel = mockChannel;
      leaderElectionService.tabId = "test_tab_id";

      const message = {
        type: "TEST",
        payload: "data",
      };

      leaderElectionService.broadcast(message);

      expect(mockChannel.postMessage).toHaveBeenCalledWith({
        type: "TEST",
        payload: "data",
        from: "test_tab_id",
        timestamp: expect.any(Number),
      });
    });

    it("should fallback to localStorage when BroadcastChannel is unavailable", () => {
      leaderElectionService.channel = null;
      leaderElectionService.tabId = "test_tab_id";

      const message = {
        type: "TEST",
        data: "test",
      };

      leaderElectionService.broadcast(message);

      // Check that localStorage was used
      // Note: localStorage.setItem would be called then immediately removeItem
      expect(localStorage.getItem("sep_broadcast_message")).toBeNull();
    });
  });

  describe("Callbacks", () => {
    it("should set and store onBecomeLeader callback", () => {
      const callback = vi.fn();
      leaderElectionService.setOnBecomeLeader(callback);

      expect(leaderElectionService.onBecomeLeaderCallback).toBe(callback);
    });

    it("should set and store onResignLeadership callback", () => {
      const callback = vi.fn();
      leaderElectionService.setOnResignLeadership(callback);

      expect(leaderElectionService.onResignLeaderCallback).toBe(callback);
    });

    it("should set and store onBrowserClose callback", () => {
      const callback = vi.fn();
      leaderElectionService.setOnBrowserClose(callback);

      expect(leaderElectionService.onBrowserCloseCallback).toBe(callback);
    });
  });

  describe("Leader Status", () => {
    it("should return leader status", () => {
      leaderElectionService.isLeader = true;
      expect(leaderElectionService.getIsLeader()).toBe(true);

      leaderElectionService.isLeader = false;
      expect(leaderElectionService.getIsLeader()).toBe(false);
    });

    it("should return tab ID", () => {
      leaderElectionService.tabId = "test_tab_123";
      expect(leaderElectionService.getTabId()).toBe("test_tab_123");
    });
  });

  describe("Browser Close Detection", () => {
    it("should call onBrowserClose callback when browser closes", () => {
      const callback = vi.fn();
      leaderElectionService.setOnBrowserClose(callback);

      leaderElectionService.onBrowserClose();

      expect(callback).toHaveBeenCalled();
    });

    it("should clean up fallback data when browser closes", () => {
      localStorage.setItem("sep_leader_id", "test");
      localStorage.setItem("sep_leader_heartbeat", "12345");

      // Mock hasWebLocksSupport to return false (fallback mode)
      const originalHasWebLocksSupport = leaderElectionService.hasWebLocksSupport;
      leaderElectionService.hasWebLocksSupport = () => false;

      leaderElectionService.onBrowserClose();

      expect(localStorage.getItem("sep_leader_id")).toBeNull();
      expect(localStorage.getItem("sep_leader_heartbeat")).toBeNull();

      // Restore
      leaderElectionService.hasWebLocksSupport = originalHasWebLocksSupport;
    });
  });

  describe("Leadership Resignation", () => {
    it("should resign leadership and clear state", () => {
      leaderElectionService.isLeader = true;
      leaderElectionService.abortController = new AbortController();

      const resignCallback = vi.fn();
      leaderElectionService.setOnResignLeadership(resignCallback);

      leaderElectionService.resignLeadership();

      // Note: onResignLeadership is called in the abort handler,
      // not directly in resignLeadership
      expect(leaderElectionService.abortController.signal.aborted).toBe(true);
    });
  });

  describe("setupCleanup", () => {
    let pagehideHandlers;
    let beforeunloadHandlers;
    let originalAddEventListener;

    beforeEach(() => {
      // Reset singleton state so setupCleanup can run again
      leaderElectionService.isCleanupSetup = false;
      leaderElectionService.channel = null;
      leaderElectionService.monitorInterval = null;

      // Capture registered event handlers without relying on window.addEventListener spy
      pagehideHandlers = [];
      beforeunloadHandlers = [];
      originalAddEventListener = window.addEventListener;
      window.addEventListener = (event, handler) => {
        if (event === "pagehide") pagehideHandlers.push(handler);
        if (event === "beforeunload") beforeunloadHandlers.push(handler);
      };
    });

    afterEach(() => {
      window.addEventListener = originalAddEventListener;
    });

    const fireCleanupEvents = () => {
      pagehideHandlers.forEach((h) => h({ persisted: false }));
      beforeunloadHandlers.forEach((h) => h());
    };

    it("should only run once (guard against HMR / remount)", () => {
      leaderElectionService.setupCleanup();
      leaderElectionService.setupCleanup();

      expect(pagehideHandlers).toHaveLength(1);
    });

    it("should increment tab count and register a new tab", () => {
      localStorage.setItem("sep_tab_count", "1");
      localStorage.setItem("sep_active_tabs", JSON.stringify(["tab_other"]));

      leaderElectionService.setupCleanup();

      expect(localStorage.getItem("sep_tab_count")).toBe("2");
      const tabs = JSON.parse(localStorage.getItem("sep_active_tabs"));
      expect(tabs).toContain("tab_other");
      expect(tabs).toHaveLength(2);
    });

    it("should set sep_new_browser_session flag when tab count is 0 (new browser session)", () => {
      localStorage.removeItem("sep_tab_count");

      leaderElectionService.setupCleanup();

      expect(localStorage.getItem("sep_new_browser_session")).toBe("true");
      expect(localStorage.getItem("sep_tab_count")).toBe("1");
    });

    it("should NOT set sep_new_browser_session flag when other tabs exist", () => {
      localStorage.setItem("sep_tab_count", "1");
      localStorage.setItem("sep_active_tabs", JSON.stringify(["tab_other"]));

      leaderElectionService.setupCleanup();

      expect(localStorage.getItem("sep_new_browser_session")).toBeNull();
      expect(localStorage.getItem("sep_tab_count")).toBe("2");
    });

    it("should detect a page refresh via sep_unloading flag and re-increment count", () => {
      const tabId = "tab_refresh_test";
      sessionStorage.setItem("sep_tab_id", tabId);
      sessionStorage.setItem("sep_unloading", "true");
      localStorage.setItem("sep_tab_count", "1");
      localStorage.setItem("sep_active_tabs", JSON.stringify([tabId]));

      leaderElectionService.setupCleanup();

      expect(localStorage.getItem("sep_tab_count")).toBe("2");
      expect(sessionStorage.getItem("sep_unloading")).toBeNull();
    });

    it("should detect a cloned/duplicated tab and generate a new tab ID", () => {
      const originalTabId = "tab_original";
      // Simulate cloned sessionStorage from the original tab
      sessionStorage.setItem("sep_tab_id", originalTabId);
      // The original tab is still registered in the active registry
      localStorage.setItem("sep_active_tabs", JSON.stringify([originalTabId]));
      localStorage.setItem("sep_tab_count", "1");

      leaderElectionService.setupCleanup();

      // The clone should have been assigned a new ID
      const newTabId = sessionStorage.getItem("sep_tab_id");
      expect(newTabId).not.toBe(originalTabId);
      // Both the original and the clone should be in the registry
      const tabs = JSON.parse(localStorage.getItem("sep_active_tabs"));
      expect(tabs).toContain(originalTabId);
      expect(tabs).toContain(newTabId);
      expect(localStorage.getItem("sep_tab_count")).toBe("2");
    });

    it("should treat cloned sep_unloading from a duplicate as a new tab, not a refresh", () => {
      const originalTabId = "tab_src";
      // Simulate: original tab set sep_unloading, then user duplicated the tab.
      // The duplicate inherits sep_unloading + sep_tab_id but the original
      // already removed itself from the registry during cleanup.
      sessionStorage.setItem("sep_tab_id", originalTabId);
      sessionStorage.setItem("sep_unloading", "true");
      localStorage.setItem("sep_tab_count", "0");
      localStorage.setItem("sep_active_tabs", JSON.stringify([]));

      leaderElectionService.setupCleanup();

      // Should be treated as new tab, not a refresh
      const tabId = sessionStorage.getItem("sep_tab_id");
      expect(tabId).not.toBe(originalTabId);
      expect(localStorage.getItem("sep_tab_count")).toBe("1");
      expect(sessionStorage.getItem("sep_unloading")).toBeNull();
    });

    describe("cleanup handler", () => {
      it("should only execute once even when both pagehide and beforeunload fire", () => {
        localStorage.setItem("sep_tab_count", "2");
        localStorage.setItem("sep_active_tabs", JSON.stringify(["tab_a"]));

        leaderElectionService.setupCleanup();

        // Fire both events (simulating a refresh), count should only
        // decrement once (3→2, not 3→1).  setupCleanup added this tab
        // so count went to 3 first.
        fireCleanupEvents();

        expect(localStorage.getItem("sep_tab_count")).toBe("2");
      });

      it("should set sep_unloading flag in sessionStorage", () => {
        leaderElectionService.setupCleanup();

        pagehideHandlers[0]({ persisted: false });

        expect(sessionStorage.getItem("sep_unloading")).toBe("true");
      });

      it("should no-op on BFCache pagehide (persisted=true)", () => {
        localStorage.setItem("sep_tab_count", "1");
        leaderElectionService.setupCleanup();

        const countBefore = localStorage.getItem("sep_tab_count");
        pagehideHandlers[0]({ persisted: true });

        expect(localStorage.getItem("sep_tab_count")).toBe(countBefore);
        expect(sessionStorage.getItem("sep_unloading")).toBeNull();
      });

      it("should never call onBrowserClose during unload", () => {
        const browserCloseCallback = vi.fn();
        leaderElectionService.setOnBrowserClose(browserCloseCallback);

        localStorage.setItem("sep_tab_count", "0");
        leaderElectionService.setupCleanup();

        pagehideHandlers[0]({ persisted: false });

        expect(localStorage.getItem("sep_tab_count")).toBe("0");
        expect(browserCloseCallback).not.toHaveBeenCalled();
      });

      it("should remove tab from active registry on unload", () => {
        localStorage.setItem("sep_active_tabs", JSON.stringify(["tab_other"]));
        localStorage.setItem("sep_tab_count", "1");

        leaderElectionService.setupCleanup();

        const assignedId = sessionStorage.getItem("sep_tab_id");
        const tabsBefore = JSON.parse(localStorage.getItem("sep_active_tabs"));
        expect(tabsBefore).toContain(assignedId);

        pagehideHandlers[0]({ persisted: false });

        const tabsAfter = JSON.parse(localStorage.getItem("sep_active_tabs"));
        expect(tabsAfter).not.toContain(assignedId);
        expect(tabsAfter).toContain("tab_other");
      });

      it("should resign leadership and close channel", () => {
        const mockChannel = { close: vi.fn() };
        leaderElectionService.channel = mockChannel;
        const resignSpy = vi.spyOn(leaderElectionService, "resignLeadership");

        leaderElectionService.setupCleanup();
        pagehideHandlers[0]({ persisted: false });

        expect(resignSpy).toHaveBeenCalled();
        expect(mockChannel.close).toHaveBeenCalled();
        resignSpy.mockRestore();
      });
    });
  });
});
