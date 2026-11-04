---
name: "Service Scaffolder"
description: "Creates new API service modules for SEP Frontend. Use when the user asks to 'add a service', 'create an API call', 'add a new endpoint', 'create a data mapper', 'connect to an API', 'add a new API integration', or 'create a backend service layer'."
---

# Service Scaffolding Skill

Follow these steps in order when creating a new API service for the SEP Frontend project.

## Required Rules

Before proceeding, ensure these rules from `.cursor/rules/` are loaded. If not auto-loaded via globs, read them:
- `services-api.mdc`
- `testing.mdc` (if creating tests)

## Decision Framework (Design First)

Before adding service files, make these architecture decisions:

### Decision 1: Does this API domain already exist?

- Existing domain service present → extend it for cohesion
- New isolated domain → create a new domain service folder/module

### Decision 2: Do we need a DataMapper?

- API shape differs from UI shape → add mapper functions in `src/services/DataMappers/`
- API shape already UI-ready → mapper optional

### Decision 3: Which error scenarios must be explicit?

- Always evaluate: `400`, `401`, `403`, `404`, `409`, `500`
- Return structured errors when caller needs status/code branching

### Decision 4: Is pagination/search part of the API contract?

- Cursor/offset navigation required → define query parameter builder and pagination metadata
- No pagination → keep request/response surface minimal

## Step 1: Add the API Route Enum

Open `src/enums/apiRoutes.js` and add the new route key:

```js
export const API_ROUTES = {
  ACCOUNT_MANAGEMENT: "account-management",
  EXPENSE_MANAGEMENT: "expense-management",
  PRODUCT_MANAGEMENT: "product-management",
  CASE_MANAGEMENT: "case-management",
  // Add new route:
  NEW_DOMAIN: "new-domain",
};
```

## Step 2: Create the Service Folder

Create the service at `src/services/{DomainName}Service/`:

```
src/services/{DomainName}Service/
├── {domainName}Service.js
└── {domainName}Service.test.js
```

## Step 3: Write the Service Module

Follow this exact pattern (based on existing services like `casesService.js`):

```js
import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

export const DomainService = {
  getResource: async (params = {}) => {
    const authHeader = await tokenService.getAuthHeader();

    if (!authHeader) {
      throw new Error("Authentication required. Please log in.");
    }

    const baseApiUrl = get("apiBaseUrl") || "/api";
    const url = `${baseApiUrl}/${API_ROUTES.NEW_DOMAIN}/resource`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
    });

    if (!response.ok) {
      await DomainService.handleApiError(response);
    }

    return await response.json();
  },

  handleApiError: async (response) => {
    if (response.status === 401) {
      throw new Error("Unauthorized access. Your session may have expired.");
    }
    if (response.status === 403) {
      throw new Error("Forbidden. You don't have permission to access this resource.");
    }
    if (response.status === 404) {
      throw new Error("Resource not found");
    }
    if (response.status === 400) {
      const errorData = await response.json();
      throw {
        status: 400,
        message: errorData.error?.message || "Bad request",
        code: errorData.error?.code,
        details: errorData.error?.details,
      };
    }
    if (response.status === 500) {
      throw new Error("Server error occurred");
    }
    throw new Error(`API call failed with status: ${response.status}`);
  },
};

export default DomainService;
```

## Step 4: Create the Test File

```js
import { DomainService } from "./domainService";
import tokenService from "../TokenService/tokenService";

vi.mock("../TokenService/tokenService", () => ({
  default: {
    getAuthHeader: vi.fn(),
  },
}));

vi.mock("../../config/prod-config", () => ({
  get: vi.fn(() => "https://api.test.com"),
}));

describe("DomainService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    tokenService.getAuthHeader.mockResolvedValue({
      Authorization: "Bearer test-token",
    });
  });

  describe("getResource", () => {
    it("fetches data with auth header", async () => {
      const mockData = { data: [] };
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
      });

      const result = await DomainService.getResource();
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/resource"),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "Bearer test-token",
          }),
        })
      );
    });

    it("throws when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValueOnce(null);
      await expect(DomainService.getResource()).rejects.toThrow(
        "Authentication required"
      );
    });
  });
});
```

## Step 5: Create a DataMapper (if needed)

If the API response shape differs from the UI form data shape, create a mapper in `src/services/DataMappers/`:

```js
export const mapApiResponseToFormData = (apiData) => {
  return {
    // Map API fields to UI field names
  };
};

export const mapFormDataToApiRequest = (formData) => {
  return {
    // Map UI fields back to API field names
  };
};
```

Keep API shapes decoupled from UI state — always transform through a mapper.
