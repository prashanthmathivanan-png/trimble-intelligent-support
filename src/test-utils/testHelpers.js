/**
 * Test helper utilities for common test operations
 */
/* eslint-disable no-undef */
import { screen } from "@testing-library/react";

/**
 * Asserts that a component has specific data attributes
 * @param {HTMLElement} element - Element to check
 * @param {Object} expectedAttrs - Expected attributes
 */
export const expectDataAttributes = (element, expectedAttrs) => {
  Object.entries(expectedAttrs).forEach(([key, value]) => {
    expect(element).toHaveAttribute(`data-${key}`, String(value));
  });
};

/**
 * Gets an element by test ID and asserts text content
 * @param {string} testId - Test ID
 * @param {string} expectedText - Expected text content
 */
export const expectTextContent = (testId, expectedText) => {
  const element = screen.getByTestId(testId);
  expect(element).toHaveTextContent(expectedText);
};

/**
 * Checks if multiple props are passed correctly to a component
 * @param {string} testId - Component test ID
 * @param {Object} expectedProps - Expected prop values as data attributes
 */
export const expectPropsPassedCorrectly = (testId, expectedProps) => {
  const element = screen.getByTestId(testId);
  expectDataAttributes(element, expectedProps);
};

/**
 * Tests that all items in an array are rendered with expected content
 * @param {string} containerTestId - Container test ID
 * @param {string} itemSelector - Item selector (class or tag)
 * @param {number} expectedCount - Expected number of items
 */
export const expectItemsRendered = (containerTestId, itemSelector, expectedCount) => {
  const container = screen.getByTestId(containerTestId);
  const items = container.querySelectorAll(itemSelector);
  expect(items).toHaveLength(expectedCount);
  return items;
};

/**
 * Creates a test for checking component prop values via test IDs
 * @param {string} componentName - Name of component being tested
 * @param {Object} propsToCheck - Map of test IDs to expected values
 * @returns {Function} Test function
 */
export const createPropTest = (componentName, propsToCheck) => {
  return () => {
    Object.entries(propsToCheck).forEach(([testId, expectedValue]) => {
      expectTextContent(testId, expectedValue);
    });
  };
};

/**
 * Waits for an element and checks if it's in the document
 * @param {string} testId - Test ID
 * @param {Object} options - Options for waitFor
 * @returns {Promise<HTMLElement>}
 */
export const waitForElement = async (testId, options = {}) => {
  const { timeout = 3000 } = options;
  return screen.findByTestId(testId, {}, { timeout });
};

/**
 * Asserts that a mock function was called with specific parameters
 * @param {Function} mockFn - Mock function
 * @param {Object} expectedParams - Expected parameters
 */
export const expectCalledWithParams = (mockFn, expectedParams) => {
  expect(mockFn).toHaveBeenCalledWith(expect.objectContaining(expectedParams));
};

/**
 * Creates test data for panel components
 * @param {Object} overrides - Override default values
 * @returns {Object} Test data
 */
export const createPanelTestData = (overrides = {}) => ({
  accountId: "ACC123",
  searchValue: "test",
  ...overrides,
});

/**
 * Asserts that a component correctly passes props to a child component
 * @param {Function} mockComponent - Mocked child component
 * @param {Object} expectedProps - Expected props
 */
export const expectChildComponentProps = (mockComponent, expectedProps) => {
  expect(mockComponent).toHaveBeenCalledWith(
    expect.objectContaining(expectedProps),
    expect.anything()
  );
};

/**
 * Tests button click handler
 * @param {string} buttonText - Button text or test ID
 * @param {Function} mockHandler - Mock handler function
 * @param {any} expectedArg - Expected argument passed to handler
 */
export const testButtonClick = async (buttonText, mockHandler, expectedArg = undefined) => {
  const button = screen.getByText(buttonText);
  button.click();

  if (expectedArg !== undefined) {
    expect(mockHandler).toHaveBeenCalledWith(expectedArg);
  } else {
    expect(mockHandler).toHaveBeenCalled();
  }
};

/**
 * Creates test suite for common component rendering tests
 * @param {Object} config - Configuration
 * @returns {Function[]} Array of test functions
 */
export const createRenderTestSuite = (config) => {
  const { requiredElements = [] } = config;

  return {
    shouldRender: () => {
      requiredElements.forEach((testId) => {
        expect(screen.getByTestId(testId)).toBeInTheDocument();
      });
    },
    shouldNotRenderWhenConditionFalse: (testIds) => {
      testIds.forEach((testId) => {
        expect(screen.queryByTestId(testId)).not.toBeInTheDocument();
      });
    },
  };
};

/**
 * Helper to test multiple sections are rendered
 * @param {string[]} testIds - Array of test IDs
 */
export const expectAllSectionsRendered = (testIds) => {
  testIds.forEach((testId) => {
    expect(screen.getByTestId(testId)).toBeInTheDocument();
  });
};

/**
 * Helper to test all sections receive the same props
 * @param {string[]} testIds - Array of test IDs
 * @param {Object} expectedProps - Expected props as data attributes
 */
export const expectAllSectionsHaveProps = (testIds, expectedProps) => {
  testIds.forEach((testId) => {
    const element = screen.getByTestId(testId);
    expectDataAttributes(element, expectedProps);
  });
};

/**
 * Helper to get all elements matching a class within a container
 * @param {HTMLElement} container - Container element
 * @param {string} className - Class name
 * @returns {NodeList} Elements
 */
export const getAllByClass = (container, className) => {
  return container.querySelectorAll(`.${className}`);
};

/**
 * Creates a suite of API error tests with common scenarios
 * @param {Function} apiFunction - The API function to test
 * @param {Array} testArgs - Arguments to pass to the API function
 * @param {Object} mocks - Mock objects needed for the test
 * @returns {Object} Test functions for different error scenarios
 */
export const createApiErrorTestSuite = (apiFunction, testArgs, mocks = {}) => {
  const { fetch: mockFetch, tokenService } = mocks;

  return {
    testUnauthorized: async () => {
      if (mockFetch) {
        mockFetch.mockResolvedValueOnce({
          ok: false,
          status: 401,
        });
      }

      await expect(apiFunction(...testArgs)).rejects.toThrow();
    },
    testNotFound: async () => {
      if (mockFetch) {
        mockFetch.mockResolvedValueOnce({
          ok: false,
          status: 404,
        });
      }

      await expect(apiFunction(...testArgs)).rejects.toThrow();
    },
    testAuthenticationFailure: async () => {
      if (tokenService) {
        tokenService.getAuthHeader.mockResolvedValueOnce(null);
      }

      await expect(apiFunction(...testArgs)).rejects.toThrow();
    },
  };
};
