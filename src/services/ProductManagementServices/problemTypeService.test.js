import { getProblemTypes } from "./problemTypeService";
import tokenService from "../TokenService/tokenService";
import { get } from "../../config/prod-config";
import { API_ROUTES } from "../../enums/apiRoutes";

vi.mock("../TokenService/tokenService");
vi.mock("../../config/prod-config");

describe("problemTypeService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tokenService.getAuthHeader.mockResolvedValue({
      Authorization: "Bearer fake-token",
    });
    get.mockImplementation((key) => {
      if (key === "apiBaseUrl") return "http://localhost/api";
      return null;
    });
  });

  it("fetches problem types for a serialization type", async () => {
    const payload = {
      data: [{ code: "DamagedShipment", displayName: "Damaged Shipment" }],
      meta: { version: "2.0" },
    };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => payload,
    });

    const result = await getProblemTypes("serialized");

    expect(result).toEqual(payload);
    expect(global.fetch).toHaveBeenCalledWith(
      `http://localhost/api/${API_ROUTES.PRODUCT_MANAGEMENT}/problem-types?serializationType=serialized`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer fake-token",
        },
      }
    );
  });

  it("throws when not authenticated", async () => {
    tokenService.getAuthHeader.mockResolvedValueOnce(null);
    await expect(getProblemTypes("serialized")).rejects.toThrow("Authentication required");
  });

  it("throws when serializationType is missing", async () => {
    await expect(getProblemTypes("")).rejects.toThrow("serializationType is required");
  });
});
