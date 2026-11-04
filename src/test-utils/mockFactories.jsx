/**
 * Mock factories for reusable test mocks
 */
import { vi } from "vitest";

/**
 * Creates a mock for useSearchTableModal hook with default values
 * @param {Object} overrides - Values to override defaults
 * @returns {Object} Mock return value
 */
export const createMockUseSearchTableModal = (overrides = {}) => ({
  searchTerm: "",
  data: [],
  loading: false,
  error: null,
  pagination: {
    currentPage: 1,
    pageSize: 12,
    totalItems: 0,
  },
  handleSearch: vi.fn(),
  handlePageChange: vi.fn(),
  ...overrides,
});

/**
 * Creates a mock SplitPanelSearchTable component
 * @param {Object} options - Configuration options
 * @returns {Function} Mock component
 */
export const createMockSplitPanelSearchTable = (options = {}) => {
  const { testIdPrefix = "split-panel-search-table" } = options;

  return (props) => (
    <div data-testid={testIdPrefix}>
      <div data-testid="panel-id">{props.panelId}</div>
      <div data-testid="title">{props.title}</div>
      <div data-testid="search-placeholder">{props.searchPlaceholder}</div>
      <div data-testid="search-min-chars">{props.searchMinChars}</div>
      {props.noResultsMessage && (
        <div data-testid="no-results-message">{props.noResultsMessage}</div>
      )}
      {props.selectable && <div data-testid="selectable">{props.selectable}</div>}
      {props.addButtonText && <div data-testid="add-button-text">{props.addButtonText}</div>}
      {props.cancelButtonText && (
        <div data-testid="cancel-button-text">{props.cancelButtonText}</div>
      )}
      {props.loading !== undefined && (
        <div data-testid="loading">{props.loading ? "true" : "false"}</div>
      )}
      {props.paginated !== undefined && (
        <div data-testid="paginated">{props.paginated ? "true" : "false"}</div>
      )}
      {props.onClose && <button onClick={props.onClose}>Close</button>}
      {props.onRowSelect && (
        <button onClick={() => props.onRowSelect({ id: "1" })}>Select Row</button>
      )}
      {props.onMultiRowSelect && (
        <button onClick={() => props.onMultiRowSelect([{ id: "1" }])}>Select</button>
      )}
    </div>
  );
};

/**
 * Creates a mock for Modus web component
 * @param {Object} options - Configuration options
 * @returns {Function} Mock component
 */
export const createMockModusComponent = (options = {}) => {
  const { componentName, defaultProps = {} } = options;

  return (props) => {
    const dataAttrs = Object.keys(props).reduce((acc, key) => {
      if (key !== "children" && key !== "slot") {
        acc[`data-${key}`] = props[key];
      }
      return acc;
    }, {});

    return (
      <div data-testid={componentName || "modus-component"} {...dataAttrs}>
        {props.children || defaultProps.children}
      </div>
    );
  };
};

/**
 * Creates a mock loader component (ModusWcLoader)
 */
export const createMockModusLoader = () => ({
  ModusWcLoader: ({ size, color, variant, slot, "aria-label": ariaLabel }) => (
    <div
      data-testid="modus-wc-loader"
      data-size={size}
      data-color={color}
      data-variant={variant}
      data-slot={slot}
      aria-label={ariaLabel}
    >
      Loading
    </div>
  ),
});

/**
 * Creates a mock for ticket segment components
 * @param {string} componentName - Name of the component
 * @returns {Object} Mock component export
 */
export const createMockTicketSegment = (componentName) => ({
  default: ({ send, isDisabled, machineState }) => (
    <div
      data-testid={componentName}
      data-disabled={isDisabled}
      data-has-send={!!send}
      data-has-state={!!machineState}
    >
      {componentName}
    </div>
  ),
});

/**
 * Creates common beforeEach setup for tests
 * @param {Object} options - Configuration options
 * @returns {Function} BeforeEach function
 */
export const createCommonBeforeEach = (options = {}) => {
  const {
    mocks = [],
    clearLocalStorage = false,
    clearSessionStorage = false,
    mockConsole = false,
  } = options;

  return () => {
    vi.clearAllMocks();

    if (mockConsole) {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(console, "log").mockImplementation(() => {});
    }

    if (clearLocalStorage) {
      localStorage.clear();
    }

    if (clearSessionStorage) {
      sessionStorage.clear();
    }

    mocks.forEach((mockSetup) => {
      if (typeof mockSetup === "function") {
        mockSetup();
      }
    });
  };
};

/**
 * Creates mock fetch response
 * @param {Object} data - Response data
 * @param {Object} options - Configuration options
 * @returns {Promise} Mock fetch response
 */
export const createMockFetchResponse = (data, options = {}) => {
  const { ok = true, status = 200 } = options;

  return Promise.resolve({
    ok,
    status,
    json: async () => data,
  });
};

/**
 * Creates mock API response with data and meta structure
 * @param {Object} data - Response data
 * @param {Object} meta - Response meta
 * @returns {Object} API response
 */
export const createMockApiResponse = (data, meta = {}) => ({
  data,
  meta: {
    status: "success",
    timestamp: new Date().toISOString(),
    ...meta,
  },
});
