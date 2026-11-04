/**
 * LeaderElectionService - Multi-tab Coordination using Web Locks API + BroadcastChannel
 *
 * This service implements leader election across browser tabs to ensure:
 * - Only one tab makes API calls (prevents duplicate requests)
 * - Automatic failover when leader tab closes
 * - Browser session detection (all tabs closed)
 * - Cross-tab state synchronization
 *
 * Implementation:
 * - Web Locks API: Manages leader election and automatic failover
 * - BroadcastChannel API: Enables cross-tab communication
 * - localStorage: Stores shared browser session data
 * - sessionStorage: Stores per-tab data
 *
 * Browser Support:
 * - Chrome 69+, Edge 79+, Firefox 96+, Safari 15.4+
 * - Fallback for older browsers included
 *
 */

class LeaderElectionService {
  constructor() {
    this.lockName = "sep_notification_leader_v1";
    this.channelName = "sep_notification_sync";
    this.isLeader = false;
    this.channel = null;
    this.abortController = null;
    this.tabId = null;
    this.onBecomeLeaderCallback = null;
    this.onResignLeaderCallback = null;
    this.onBrowserCloseCallback = null;
    this.messageHandlers = new Map();
    this.isInitialized = false;
    this.isCleanupSetup = false;
  }

  /**
   * Initialize the leader election service
   * Must be called before any other methods
   *
   * @returns {Promise<boolean>} True if this tab became the leader
   */
  async initialize() {
    if (this.isInitialized) {
      return this.isLeader;
    }

    // Generate or retrieve tab ID
    this.tabId = this.getOrCreateTabId();

    // Setup BroadcastChannel for cross-tab communication
    this.setupChannel();

    // Check if this will be the first tab (leader) before starting election
    let willBeLeader = false;

    if (this.hasWebLocksSupport()) {
      try {
        const state = await navigator.locks.query();
        const existingLock = state.held.find((lock) => lock.name === this.lockName);
        const pendingLock = state.pending.find((lock) => lock.name === this.lockName);

        // If no one holds the lock and no one is waiting, we'll be the leader
        willBeLeader = !existingLock && !pendingLock;
      } catch {
        // Ignore query failures; this is only a best-effort pre-check
      }
    }

    // Start leader election (don't await - it runs in background)
    this.startLeaderElection();

    this.isInitialized = true;
    return willBeLeader;
  }

  /**
   * Check if Web Locks API is supported
   */
  hasWebLocksSupport() {
    return typeof window !== "undefined" && "locks" in navigator && window.isSecureContext;
  }

  /**
   * Check if BroadcastChannel API is supported
   */
  hasBroadcastChannelSupport() {
    return typeof window !== "undefined" && "BroadcastChannel" in window;
  }

  /**
   * Get or create a unique tab ID stored in sessionStorage
   * This ID persists across page refreshes within the same tab
   */
  getOrCreateTabId() {
    let tabId = sessionStorage.getItem("sep_tab_id");

    if (!tabId) {
      // Generate a unique ID for this tab
      tabId = `tab_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
      sessionStorage.setItem("sep_tab_id", tabId);
    }

    return tabId;
  }

  /**
   * Setup BroadcastChannel for cross-tab communication
   */
  setupChannel() {
    if (!this.hasBroadcastChannelSupport()) {
      this.setupStorageEventFallback();
      return;
    }

    this.channel = new BroadcastChannel(this.channelName);

    // Handle incoming messages
    this.channel.onmessage = (event) => {
      // Ignore messages from ourselves
      if (event.data.from === this.tabId) return;

      this.handleMessage(event.data);
    };
  }

  /**
   * Fallback to storage events for browsers without BroadcastChannel
   */
  setupStorageEventFallback() {
    window.addEventListener("storage", (event) => {
      if (event.key === "sep_broadcast_message") {
        try {
          const message = JSON.parse(event.newValue);
          if (message.from !== this.tabId) {
            this.handleMessage(message);
          }
        } catch {
          // Ignore JSON parse errors from invalid broadcast messages
        }
      }
    });
  }

  /**
   * Handle incoming messages from other tabs
   */
  handleMessage(data) {
    const handler = this.messageHandlers.get(data.type);

    if (handler && typeof handler === "function") {
      handler(data);
    }
  }

  /**
   * Register a message handler for a specific message type
   *
   * @param {string} messageType - Type of message to handle
   * @param {Function} handler - Handler function
   */
  onMessage(messageType, handler) {
    this.messageHandlers.set(messageType, handler);
  }

  /**
   * Broadcast a message to all other tabs
   *
   * @param {Object} message - Message to broadcast
   */
  broadcast(message) {
    const fullMessage = {
      ...message,
      from: this.tabId,
      timestamp: Date.now(),
    };

    if (this.channel) {
      // Use BroadcastChannel
      this.channel.postMessage(fullMessage);
    } else {
      // Fallback to localStorage
      try {
        localStorage.setItem("sep_broadcast_message", JSON.stringify(fullMessage));
        // Clear immediately to allow repeated messages
        localStorage.removeItem("sep_broadcast_message");
      } catch {
        // Ignore storage errors - not critical for operation
      }
    }
  }

  /**
   * Start leader election using Web Locks API
   * This runs in the background and doesn't block initialization
   */
  startLeaderElection() {
    if (!this.hasWebLocksSupport()) {
      this.fallbackLeaderElection();
      return;
    }

    this.abortController = new AbortController();

    // Run leader election in background (don't await)
    // The lock acquisition is asynchronous and will call onBecomeLeader when ready
    navigator.locks
      .request(this.lockName, { signal: this.abortController.signal }, async () => {
        // Lock acquired - we are the leader!
        await this.onBecomeLeader();

        // Hold the lock indefinitely until tab closes
        return new Promise((resolve) => {
          // Listen for abort signal (when tab closes or we resign)
          this.abortController.signal.addEventListener("abort", () => {
            this.onResignLeadership();
            resolve();
          });
        });
      })
      .catch((error) => {
        if (error.name === "AbortError") {
          // Expected when tab closes
        } else {
          // Non-abort error in lock acquisition - fall back to localStorage-based election
          this.fallbackLeaderElection();
        }
      });
  }

  /**
   * Fallback leader election for browsers without Web Locks
   * Uses localStorage + heartbeat mechanism
   */
  async fallbackLeaderElection() {
    const HEARTBEAT_INTERVAL = 5000;
    const HEARTBEAT_TIMEOUT = 10000;

    const tryBecomeLeader = () => {
      const currentLeader = localStorage.getItem("sep_leader_id");
      const lastHeartbeat = parseInt(localStorage.getItem("sep_leader_heartbeat") || "0");
      const now = Date.now();

      // Become leader if no leader or leader is dead
      if (!currentLeader || now - lastHeartbeat > HEARTBEAT_TIMEOUT) {
        localStorage.setItem("sep_leader_id", this.tabId);
        localStorage.setItem("sep_leader_heartbeat", now.toString());

        // Wait a bit to see if anyone contests
        setTimeout(() => {
          if (localStorage.getItem("sep_leader_id") === this.tabId) {
            if (!this.isLeader) {
              this.onBecomeLeader();

              // Start heartbeat
              this.heartbeatInterval = setInterval(() => {
                if (this.isLeader) {
                  localStorage.setItem("sep_leader_heartbeat", Date.now().toString());
                }
              }, HEARTBEAT_INTERVAL);
            }
          }
        }, 100);
      }
    };

    // Try to become leader
    tryBecomeLeader();

    // Monitor leader health
    this.monitorInterval = setInterval(() => {
      const currentLeader = localStorage.getItem("sep_leader_id");
      if (currentLeader !== this.tabId && !this.isLeader) {
        tryBecomeLeader();
      }
    }, HEARTBEAT_INTERVAL);
  }

  /**
   * Called when this tab becomes the leader
   */
  async onBecomeLeader() {
    this.isLeader = true;

    // Announce leadership
    this.broadcast({ type: "NEW_LEADER", leaderId: this.tabId });

    // Call user-defined callback
    if (this.onBecomeLeaderCallback) {
      try {
        await this.onBecomeLeaderCallback();
      } catch {
        // Ignore callback errors to prevent leadership disruption
      }
    }
  }

  /**
   * Called when this tab resigns from leadership
   */
  onResignLeadership() {
    if (!this.isLeader) return;
    this.isLeader = false;

    // Announce resignation
    this.broadcast({ type: "LEADER_RESIGNED", formerLeaderId: this.tabId });

    // Call user-defined callback
    if (this.onResignLeaderCallback) {
      try {
        this.onResignLeaderCallback();
      } catch {
        // Ignore callback errors during resignation
      }
    }

    // Check if this was the last tab
    setTimeout(() => this.checkIfLastTab(), 100);
  }

  /**
   * Check if this was the last tab in the browser
   * If so, trigger browser close cleanup
   */
  async checkIfLastTab() {
    if (this.hasWebLocksSupport()) {
      try {
        const state = await navigator.locks.query();

        // Check if anyone else is waiting for the lock
        const waiting = state.pending?.filter((lock) => lock.name === this.lockName) || [];

        if (waiting.length === 0) {
          this.onBrowserClose();
        }
      } catch {
        // Ignore lock query errors during browser close detection
      }
    } else {
      // Fallback: check if leader ID is still set
      setTimeout(() => {
        const currentLeader = localStorage.getItem("sep_leader_id");
        if (!currentLeader) {
          this.onBrowserClose();
        }
      }, 200);
    }
  }

  /**
   * Called when all tabs are closed (browser session ends)
   */
  onBrowserClose() {
    // Call user-defined callback
    if (this.onBrowserCloseCallback) {
      try {
        this.onBrowserCloseCallback();
      } catch {
        // Ignore callback errors during browser close
      }
    }

    // Clean up fallback data if using fallback
    if (!this.hasWebLocksSupport()) {
      localStorage.removeItem("sep_leader_id");
      localStorage.removeItem("sep_leader_heartbeat");
    }
  }

  /**
   * Set callback for when this tab becomes leader
   *
   * @param {Function} callback - Async function to call
   */
  setOnBecomeLeader(callback) {
    this.onBecomeLeaderCallback = callback;
  }

  /**
   * Set callback for when this tab resigns leadership
   *
   * @param {Function} callback - Function to call
   */
  setOnResignLeadership(callback) {
    this.onResignLeaderCallback = callback;
  }

  /**
   * Set callback for when browser closes (all tabs)
   *
   * @param {Function} callback - Function to call
   */
  setOnBrowserClose(callback) {
    this.onBrowserCloseCallback = callback;
  }

  /**
   * Manually resign leadership
   * Useful for testing or manual control
   */
  resignLeadership() {
    if (this.abortController) {
      this.abortController.abort();
    }

    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    if (this.isLeader && !this.hasWebLocksSupport()) {
      localStorage.removeItem("sep_leader_id");
    }
  }

  /**
   * Cleanup - called when tab is closing
   * Sets up event listeners for page unload
   */
  setupCleanup() {
    // Guard against multiple calls (e.g., HMR, provider remount)
    if (this.isCleanupSetup) {
      return;
    }
    this.isCleanupSetup = true;

    const TAB_COUNT_KEY = "sep_tab_count";
    const ACTIVE_TABS_KEY = "sep_active_tabs";

    const isRefresh = sessionStorage.getItem("sep_unloading") === "true";

    // Get or create a tab ID. Browsers clone sessionStorage when duplicating
    // a tab, so a cloned tab will initially carry the original's ID.
    let tabId = sessionStorage.getItem("sep_tab_id");
    if (!tabId) {
      tabId = `tab_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
      sessionStorage.setItem("sep_tab_id", tabId);
    }

    // Active-tab registry in localStorage lets us detect cloned tabs whose
    // sessionStorage was copied (including sep_tab_id and sep_unloading).
    let activeTabs;
    try {
      activeTabs = new Set(JSON.parse(localStorage.getItem(ACTIVE_TABS_KEY) || "[]"));
    } catch {
      activeTabs = new Set();
    }

    if (isRefresh && !activeTabs.has(tabId)) {
      // sep_unloading was inherited from a cloned tab, not from a real
      // refresh of this tab (whose ID would still be in the registry).
      // Treat this as a brand-new tab instead.
      sessionStorage.removeItem("sep_unloading");
      tabId = `tab_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
      sessionStorage.setItem("sep_tab_id", tabId);
      // Fall through to the new-tab branch below
    } else if (isRefresh) {
      // Genuine refresh — undo the decrement that happened during unload
      sessionStorage.removeItem("sep_unloading");
      const count = parseInt(localStorage.getItem(TAB_COUNT_KEY) || "0");
      localStorage.setItem(TAB_COUNT_KEY, String(count + 1));
      activeTabs.add(tabId);
      localStorage.setItem(ACTIVE_TABS_KEY, JSON.stringify([...activeTabs]));
    }

    if (!isRefresh || !activeTabs.has(tabId)) {
      // New tab (or clone that was reassigned above)
      if (activeTabs.has(tabId)) {
        // The ID is already registered by another live tab — this is a
        // duplicated/restored tab. Mint a fresh ID.
        tabId = `tab_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
        sessionStorage.setItem("sep_tab_id", tabId);
      }

      const currentCount = parseInt(localStorage.getItem(TAB_COUNT_KEY) || "0");
      if (currentCount === 0) {
        localStorage.setItem("sep_new_browser_session", "true");
        activeTabs.clear();
      }
      activeTabs.add(tabId);
      localStorage.setItem(ACTIVE_TABS_KEY, JSON.stringify([...activeTabs]));
      localStorage.setItem(TAB_COUNT_KEY, String(currentCount + 1));
    }

    let cleanupExecuted = false;
    const cleanup = (event) => {
      // pagehide fires for BFCache navigations (back/forward) where the page
      // is not actually closing. Decrementing state in that case would leave
      // cross-tab counters inconsistent when the page is restored.
      if (event && event.persisted) return;
      if (cleanupExecuted) return;
      cleanupExecuted = true;

      sessionStorage.setItem("sep_unloading", "true");

      const count = parseInt(localStorage.getItem(TAB_COUNT_KEY) || "1");
      localStorage.setItem(TAB_COUNT_KEY, String(Math.max(0, count - 1)));

      try {
        const tabs = new Set(JSON.parse(localStorage.getItem(ACTIVE_TABS_KEY) || "[]"));
        tabs.delete(tabId);
        localStorage.setItem(ACTIVE_TABS_KEY, JSON.stringify([...tabs]));
      } catch {
        // Ignore registry errors during unload
      }

      this.resignLeadership();

      // Close channel
      if (this.channel) {
        this.channel.close();
      }

      // Clear monitoring interval
      if (this.monitorInterval) {
        clearInterval(this.monitorInterval);
      }
    };

    // Use pagehide (most reliable across browsers and mobile)
    window.addEventListener("pagehide", cleanup);

    // Fallback to beforeunload
    window.addEventListener("beforeunload", cleanup);
  }

  /**
   * Get the current leader status
   *
   * @returns {boolean} True if this tab is the leader
   */
  getIsLeader() {
    return this.isLeader;
  }

  /**
   * Get the tab ID
   *
   * @returns {string} Unique tab identifier
   */
  getTabId() {
    return this.tabId;
  }
}

// Export singleton instance
const leaderElectionService = new LeaderElectionService();
export default leaderElectionService;
