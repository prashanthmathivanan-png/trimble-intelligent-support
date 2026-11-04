/**
 * Common service mock utilities
 */
/* eslint-env node */
/* global global */
import { vi } from "vitest";

/**
 * Sets up common token service mocks
 * @param {Object} options - Configuration options
 */
export const setupTokenServiceMock = (options = {}) => {
  const { authHeader = { Authorization: "Bearer test-token" }, validToken = "mock-token" } =
    options;

  const tokenService = {
    getAuthHeader: vi.fn().mockResolvedValue(authHeader),
    getValidAccessToken: vi.fn().mockResolvedValue(validToken),
  };

  return tokenService;
};

/**
 * Sets up fetch mock with default or custom behavior
 * @param {Object} options - Configuration options
 */
export const setupFetchMock = (options = {}) => {
  const { defaultResponse = null } = options;

  global.fetch = vi.fn();

  if (defaultResponse) {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => defaultResponse,
    });
  }

  return global.fetch;
};

/**
 * Creates mock for config module
 * @param {Object} configValues - Configuration values
 */
export const setupConfigMock = (configValues = {}) => {
  const defaultConfig = {
    API_USE_MOCK: false,
    apiBaseUrl: "/api",
    ...configValues,
  };

  return vi.fn().mockImplementation((key) => defaultConfig[key] || null);
};

/**
 * Sets up common error response scenarios
 */
export const createErrorResponses = () => ({
  unauthorized: {
    ok: false,
    status: 401,
  },
  notFound: {
    ok: false,
    status: 404,
  },
  serverError: {
    ok: false,
    status: 500,
  },
  badRequest: {
    ok: false,
    status: 400,
  },
});

/**
 * Creates a mock for notification service
 */
export const setupNotificationServiceMock = () => ({
  calculatePollOffset: vi.fn().mockReturnValue(0),
  formatBadgeText: vi.fn().mockReturnValue("5"),
  getPopupData: vi.fn().mockReturnValue([]),
  getLastPollTime: vi.fn().mockReturnValue(null),
  isLastPollTimeFresh: vi.fn().mockReturnValue(false),
  setLastPollTime: vi.fn().mockImplementation(() => {}),
  getNotificationLastSeenAt: vi.fn().mockReturnValue(null),
  setNotificationLastSeenAt: vi.fn().mockImplementation(() => {}),
  getBrowserSessionStartTime: vi.fn().mockReturnValue(null),
  setBrowserSessionStartTime: vi.fn().mockImplementation(() => {}),
  getAppOpenedAt: vi.fn().mockReturnValue(null),
  setAppOpenedAt: vi.fn().mockImplementation(() => {}),
  clearAppOpenedAt: vi.fn().mockImplementation(() => {}),
  getStoredCaseList: vi.fn().mockReturnValue([]),
  mergeCaseList: vi.fn().mockImplementation((list) => list),
  saveCaseList: vi.fn().mockImplementation(() => {}),
  clearCaseList: vi.fn().mockImplementation(() => {}),
  clearBrowserSessionData: vi.fn().mockImplementation(() => {}),
  shouldFilterByRequestedByMe: vi.fn().mockReturnValue(false),
  getNotificationsSince: vi.fn(),
  processNotificationResponse: vi.fn(),
  updateNotificationLastSeen: vi.fn(),
  getTotalCount: vi.fn().mockReturnValue(0),
  setTotalCount: vi.fn().mockImplementation(() => {}),
  clearTotalCount: vi.fn().mockImplementation(() => {}),
  getLatestPollCaseNumbers: vi.fn().mockReturnValue([]),
  setLatestPollCaseNumbers: vi.fn().mockImplementation(() => {}),
  clearLatestPollCaseNumbers: vi.fn().mockImplementation(() => {}),
  getNotificationFilter: vi.fn().mockReturnValue("requestedByMe"),
  setNotificationFilter: vi.fn().mockImplementation(() => {}),
  clearLastSeenCaseNumbers: vi.fn().mockImplementation(() => {}),
  setLastSeenCaseNumbers: vi.fn().mockImplementation(() => {}),
  getLastSeenCaseNumbers: vi.fn().mockReturnValue([]),
  clearBrowserSessionStartTime: vi.fn().mockImplementation(() => {}),
  clearLastPollTime: vi.fn().mockImplementation(() => {}),
});

/**
 * Sets up leader election service mock
 */
export const setupLeaderElectionMock = () => ({
  initialize: vi.fn().mockResolvedValue(true),
  setOnBrowserClose: vi.fn().mockImplementation(() => {}),
  onMessage: vi.fn().mockImplementation(() => {}),
  broadcast: vi.fn().mockImplementation(() => {}),
});

/**
 * Creates mock for JWT decode
 * @param {Object} userData - User data to return
 */
export const setupJwtDecodeMock = (
  userData = {
    given_name: "John",
    family_name: "Doe",
    email: "john.doe@example.com",
    picture: "profile-pic-url",
  }
) => {
  return vi.fn().mockReturnValue(userData);
};

/**
 * Sets up local storage mock
 * @param {Object} values - Values to store
 */
export const setupLocalStorageMock = (values = {}) => {
  const getItemMock = vi.fn().mockImplementation((key) => values[key] || null);
  return { getItemFromLocalStorage: getItemMock };
};
