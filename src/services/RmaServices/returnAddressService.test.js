import { ReturnAddressService } from "./returnAddressService";
import tokenService from "../TokenService/tokenService";

vi.mock("../TokenService/tokenService", () => ({
  default: { getAuthHeader: vi.fn() },
}));

vi.mock("../../config/prod-config", () => ({
  get: vi.fn(() => "https://api.test.com"),
}));

describe("ReturnAddressService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    tokenService.getAuthHeader.mockResolvedValue({ Authorization: "Bearer test-token" });
  });

  describe("getReturnAddresses", () => {
    it("fetches from the site-addresses endpoint with filter/page/limit query params", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [
            {
              salesforceId: "SITE-000184",
              fchPartySiteId: "894102",
              name: "Dayton Receiving Dock",
              addressLine1: "5475 Kellenburger Road",
              addressLine2: "Building 1 Door 6",
              city: "Dayton",
              state: "OH",
              country: "US",
              postalCode: "45424",
            },
          ],
          pagination: {
            totalItems: 1,
            hasNext: false,
            hasPrevious: false,
          },
        }),
      });

      const result = await ReturnAddressService.getReturnAddresses("FCH-100020", {
        filter: "dayton",
        page: 1,
        limit: 25,
      });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(
          "https://api.test.com/account-management/FCH-100020/site-addresses"
        ),
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({ Authorization: "Bearer test-token" }),
        })
      );

      const requestedUrl = global.fetch.mock.calls[0][0];
      expect(requestedUrl).toContain("api-version=1.0");
      expect(requestedUrl).toContain("filter=dayton");
      expect(requestedUrl).toContain("page=1");
      expect(requestedUrl).toContain("limit=25");

      expect(result).toEqual({
        data: [
          expect.objectContaining({
            addressId: "SITE-000184",
            fchPartySiteId: "894102",
            recipientName: "Dayton Receiving Dock",
            addressLine1: "5475 Kellenburger Road",
            addressLine2: "Building 1 Door 6",
            city: "Dayton",
            state: "OH",
            countryName: "US",
            postalCode: "45424",
          }),
        ],
        pagination: { total: 1, hasNextPage: false, hasPreviousPage: false },
      });
    });

    it("throws when not authenticated", async () => {
      tokenService.getAuthHeader.mockResolvedValueOnce(null);

      await expect(ReturnAddressService.getReturnAddresses("FCH-100020")).rejects.toThrow(
        "Authentication required"
      );
    });

    it("throws a session-expired error on 401", async () => {
      global.fetch.mockResolvedValueOnce({ ok: false, status: 401 });

      await expect(ReturnAddressService.getReturnAddresses("FCH-100020")).rejects.toThrow(
        "Unauthorized access. Your session may have expired."
      );
    });

    it("throws a forbidden error on 403", async () => {
      global.fetch.mockResolvedValueOnce({ ok: false, status: 403 });

      await expect(ReturnAddressService.getReturnAddresses("FCH-100020")).rejects.toThrow(
        "Forbidden. You don't have permission to access this resource."
      );
    });

    it("returns an empty result on 404 instead of throwing", async () => {
      global.fetch.mockResolvedValueOnce({ ok: false, status: 404 });

      const result = await ReturnAddressService.getReturnAddresses("FCH-100020");

      expect(result).toEqual({
        data: [],
        pagination: { total: 0, hasNextPage: false, hasPreviousPage: false },
      });
    });

    it("throws a generic error for other failure statuses", async () => {
      global.fetch.mockResolvedValueOnce({ ok: false, status: 500 });

      await expect(ReturnAddressService.getReturnAddresses("FCH-100020")).rejects.toThrow(
        "Failed to fetch return addresses: 500"
      );
    });

    it("maps a response missing pagination metadata gracefully", async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: [] }),
      });

      const result = await ReturnAddressService.getReturnAddresses("FCH-100020");

      expect(result).toEqual({
        data: [],
        pagination: { total: 0, hasNextPage: false, hasPreviousPage: false },
      });
    });
  });
});
