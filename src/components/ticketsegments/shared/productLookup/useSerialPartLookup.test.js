import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useSerialPartLookup } from "./useSerialPartLookup";
import { getPartNumbers } from "../../../../services/ProductManagementServices/serialToPartService";
import {
  getProductDetails,
  tryGetServicePartDetails,
} from "../../../../services/ProductManagementServices/productService";
import { CASE_TYPES } from "../../../../enums/caseTypes";

vi.mock("../../../../services/ProductManagementServices/serialToPartService", () => ({
  getPartNumbers: vi.fn(),
}));

vi.mock("../../../../services/ProductManagementServices/productService", () => ({
  getProductDetails: vi.fn(),
  tryGetServicePartDetails: vi.fn(),
}));

const createDeferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("useSerialPartLookup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null and skips API call for empty serial number", async () => {
    const { result } = renderHook(() => useSerialPartLookup({ caseType: "Service Support Case" }));
    const response = await result.current.handleSerialSearch("");
    expect(response).toBeNull();
    expect(getPartNumbers).not.toHaveBeenCalled();
  });

  it("sets options and calls onSerialSuccess on serial lookup success", async () => {
    const onSerialSuccess = vi.fn();
    getPartNumbers.mockResolvedValue([{ label: "PN-1", value: "PN-1" }]);

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: "Service Support Case",
        callbacks: { onSerialSuccess },
      })
    );

    let response;
    await act(async () => {
      response = await result.current.handleSerialSearch("SN-1");
    });

    expect(response).toEqual([{ label: "PN-1", value: "PN-1" }]);
    expect(result.current.partNumberOptions).toEqual([{ label: "PN-1", value: "PN-1" }]);
    expect(onSerialSuccess).toHaveBeenCalledWith([{ label: "PN-1", value: "PN-1" }]);
    expect(result.current.loadingStates.serialNumber).toBe(false);
  });

  it("calls onSerialEmpty when serial search returns no options", async () => {
    const onSerialEmpty = vi.fn();
    getPartNumbers.mockResolvedValue([]);

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: "Service Support Case",
        callbacks: { onSerialEmpty },
      })
    );

    let response;
    await act(async () => {
      response = await result.current.handleSerialSearch("SN-EMPTY");
    });
    expect(response).toBeNull();
    expect(onSerialEmpty).toHaveBeenCalledWith("SN-EMPTY");
  });

  it("calls onSerialError when serial lookup fails", async () => {
    const onSerialError = vi.fn();
    const serialError = new Error("serial failed");
    getPartNumbers.mockRejectedValue(serialError);

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: "Service Support Case",
        callbacks: { onSerialError },
      })
    );

    let response;
    await act(async () => {
      response = await result.current.handleSerialSearch("SN-ERR");
    });
    expect(response).toBeNull();
    expect(onSerialError).toHaveBeenCalledWith(serialError);
    expect(result.current.partNumberOptions).toEqual([]);
  });

  it("ignores stale serial lookup results from older requests", async () => {
    const first = createDeferred();
    const second = createDeferred();
    getPartNumbers
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise);

    const { result } = renderHook(() => useSerialPartLookup({ caseType: "Service Support Case" }));

    act(() => {
      void result.current.handleSerialSearch("SN-OLD");
      void result.current.handleSerialSearch("SN-NEW");
    });

    await act(async () => {
      second.resolve([{ label: "NEW", value: "NEW" }]);
      await second.promise;
    });

    await waitFor(() => {
      expect(result.current.partNumberOptions).toEqual([{ label: "NEW", value: "NEW" }]);
    });

    await act(async () => {
      first.resolve([{ label: "OLD", value: "OLD" }]);
      await first.promise;
    });

    expect(result.current.partNumberOptions).toEqual([{ label: "NEW", value: "NEW" }]);
  });

  it("returns null and skips details API call for empty part number", async () => {
    const { result } = renderHook(() => useSerialPartLookup({ caseType: "DWCR" }));
    const response = await result.current.handlePartSearch("SN-1", "");
    expect(response).toBeNull();
    expect(getProductDetails).not.toHaveBeenCalled();
  });

  it("calls getProductDetails with caseType and triggers onPartSuccess", async () => {
    const onPartSuccess = vi.fn();
    getProductDetails.mockResolvedValue({ data: { partName: "Widget" } });

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: "DWCR",
        callbacks: { onPartSuccess },
      })
    );

    let response;
    await act(async () => {
      response = await result.current.handlePartSearch("SN-1", "PN-1");
    });

    expect(getProductDetails).toHaveBeenCalledWith("SN-1", "PN-1", "DWCR");
    expect(response).toEqual({ partName: "Widget" });
    expect(onPartSuccess).toHaveBeenCalledWith({ partName: "Widget" }, "PN-1");
    expect(result.current.loadingStates.partNumber).toBe(false);
  });

  it("calls onPartError on details lookup failure", async () => {
    const onPartError = vi.fn();
    const detailsError = new Error("details failed");
    getProductDetails.mockRejectedValue(detailsError);

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: "DWCR",
        callbacks: { onPartError },
      })
    );

    let response;
    await act(async () => {
      response = await result.current.handlePartSearch("SN-1", "PN-2");
    });
    expect(response).toBeNull();
    expect(onPartError).toHaveBeenCalledWith(detailsError, "PN-2");
  });

  it("ignores stale part details responses from older requests", async () => {
    const first = createDeferred();
    const second = createDeferred();
    getProductDetails
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise);

    const onPartSuccess = vi.fn();
    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: "DWCR",
        callbacks: { onPartSuccess },
      })
    );

    act(() => {
      void result.current.handlePartSearch("SN-1", "PN-OLD");
      void result.current.handlePartSearch("SN-1", "PN-NEW");
    });

    await act(async () => {
      second.resolve({ data: { partName: "Newer Part" } });
      await second.promise;
    });

    expect(onPartSuccess).toHaveBeenCalledTimes(1);
    expect(onPartSuccess).toHaveBeenCalledWith({ partName: "Newer Part" }, "PN-NEW");

    await act(async () => {
      first.resolve({ data: { partName: "Older Part" } });
      await first.promise;
    });

    expect(onPartSuccess).toHaveBeenCalledTimes(1);
  });

  it("calls service-part fallback when product details returns no data", async () => {
    const onPartSuccess = vi.fn();
    getProductDetails.mockResolvedValue({ data: null, meta: { status: "success" } });
    tryGetServicePartDetails.mockResolvedValue({
      servicePartNumber: "SP-200",
      partDescription: "Fallback Part",
    });

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: CASE_TYPES.REPAIR_ASSISTANCE,
        enableServicePartFallback: true,
        callbacks: { onPartSuccess },
      })
    );

    let response;
    await act(async () => {
      response = await result.current.handlePartSearch("", "SP-200");
    });

    expect(tryGetServicePartDetails).toHaveBeenCalledWith("SP-200", CASE_TYPES.REPAIR_ASSISTANCE);
    expect(response).toEqual({
      servicePartNumber: "SP-200",
      partDescription: "Fallback Part",
    });
    expect(onPartSuccess).toHaveBeenCalledWith(
      { servicePartNumber: "SP-200", partDescription: "Fallback Part" },
      "SP-200",
      { isServicePart: true }
    );
  });

  it("does not call onPartError for stale 404 fallback after newer search succeeds", async () => {
    const product404 = createDeferred();
    const fallback = createDeferred();
    const notFoundError = new Error("Product details not found.");
    notFoundError.statusCode = 404;

    getProductDetails
      .mockImplementationOnce(() => product404.promise)
      .mockResolvedValueOnce({ data: { partName: "Newer Part" } });
    tryGetServicePartDetails.mockImplementationOnce(() => fallback.promise);

    const onPartSuccess = vi.fn();
    const onPartError = vi.fn();
    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: CASE_TYPES.REPAIR_ASSISTANCE,
        enableServicePartFallback: true,
        callbacks: { onPartSuccess, onPartError },
      })
    );

    act(() => {
      void result.current.handlePartSearch("", "PN-OLD");
    });

    await act(async () => {
      product404.reject(notFoundError);
      await product404.promise.catch(() => {});
    });

    act(() => {
      void result.current.handlePartSearch("", "PN-NEW");
    });

    await waitFor(() => {
      expect(onPartSuccess).toHaveBeenCalledTimes(1);
    });
    expect(onPartSuccess).toHaveBeenCalledWith({ partName: "Newer Part" }, "PN-NEW");

    await act(async () => {
      fallback.resolve(null);
      await fallback.promise;
    });

    expect(onPartError).not.toHaveBeenCalled();
    expect(onPartSuccess).toHaveBeenCalledTimes(1);
  });

  it("calls onPartSuccess with isServicePart when product 404 falls back to service part", async () => {
    const onPartSuccess = vi.fn();
    const notFoundError = new Error("Product details not found.");
    notFoundError.statusCode = 404;
    getProductDetails.mockRejectedValue(notFoundError);
    tryGetServicePartDetails.mockResolvedValue({
      servicePartNumber: "SP-100",
      partDescription: "Service Part",
    });

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: CASE_TYPES.REPAIR_ASSISTANCE,
        enableServicePartFallback: true,
        callbacks: { onPartSuccess },
      })
    );

    let response;
    await act(async () => {
      response = await result.current.handlePartSearch("", "SP-100");
    });

    expect(tryGetServicePartDetails).toHaveBeenCalledWith("SP-100", CASE_TYPES.REPAIR_ASSISTANCE);
    expect(response).toEqual({
      servicePartNumber: "SP-100",
      partDescription: "Service Part",
    });
    expect(onPartSuccess).toHaveBeenCalledWith(
      { servicePartNumber: "SP-100", partDescription: "Service Part" },
      "SP-100",
      { isServicePart: true }
    );
  });

  it("calls onPartError when product 404 and service-part fallback also fails", async () => {
    const onPartError = vi.fn();
    const notFoundError = new Error("Product details not found.");
    notFoundError.statusCode = 404;
    getProductDetails.mockRejectedValue(notFoundError);
    tryGetServicePartDetails.mockResolvedValue(null);

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
        enableServicePartFallback: true,
        callbacks: { onPartError },
      })
    );

    let response;
    await act(async () => {
      response = await result.current.handlePartSearch("", "PN-MISSING");
    });

    expect(tryGetServicePartDetails).toHaveBeenCalledWith(
      "PN-MISSING",
      CASE_TYPES.ADMINISTRATIVE_ASSISTANCE
    );
    expect(response).toBeNull();
    expect(onPartError).toHaveBeenCalledWith(notFoundError, "PN-MISSING");
  });

  it("calls onPartError with the service-part 400 message after product 404", async () => {
    const onPartError = vi.fn();
    const notFoundError = new Error("Product details not found.");
    notFoundError.statusCode = 404;
    const servicePartError = new Error("Service part validation failed.");
    servicePartError.statusCode = 400;
    getProductDetails.mockRejectedValue(notFoundError);
    tryGetServicePartDetails.mockRejectedValue(servicePartError);

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: CASE_TYPES.ADMINISTRATIVE_ASSISTANCE,
        enableServicePartFallback: true,
        callbacks: { onPartError },
      })
    );

    await act(async () => {
      await result.current.handlePartSearch("", "PN-INVALID");
    });

    expect(onPartError).toHaveBeenCalledWith(servicePartError, "PN-INVALID");
  });

  it("does not call service-part fallback when enableServicePartFallback is false", async () => {
    const onPartError = vi.fn();
    const notFoundError = new Error("Product details not found.");
    notFoundError.statusCode = 404;
    getProductDetails.mockRejectedValue(notFoundError);

    const { result } = renderHook(() =>
      useSerialPartLookup({
        caseType: "Service Support Case",
        callbacks: { onPartError },
      })
    );

    await act(async () => {
      await result.current.handlePartSearch("", "PN-1");
    });

    expect(tryGetServicePartDetails).not.toHaveBeenCalled();
    expect(onPartError).toHaveBeenCalledWith(notFoundError, "PN-1");
  });

  describe("lookup value normalization", () => {
    it("trims serial number before calling getPartNumbers", async () => {
      getPartNumbers.mockResolvedValue([{ label: "PN-1", value: "PN-1" }]);

      const { result } = renderHook(() =>
        useSerialPartLookup({ caseType: "Service Support Case" })
      );

      await act(async () => {
        await result.current.handleSerialSearch("  SN-1  ");
      });

      expect(getPartNumbers).toHaveBeenCalledWith("SN-1");
    });

    it("returns null and skips serial lookup for whitespace-only serial number", async () => {
      const { result } = renderHook(() =>
        useSerialPartLookup({ caseType: "Service Support Case" })
      );

      const response = await result.current.handleSerialSearch("   ");

      expect(response).toBeNull();
      expect(getPartNumbers).not.toHaveBeenCalled();
    });

    it("trims serial and part numbers before calling getProductDetails", async () => {
      getProductDetails.mockResolvedValue({ data: { partName: "Widget" } });

      const { result } = renderHook(() =>
        useSerialPartLookup({ caseType: CASE_TYPES.REPAIR_ASSISTANCE })
      );

      await act(async () => {
        await result.current.handlePartSearch("  SN-1  ", "  PN-1  ");
      });

      expect(getProductDetails).toHaveBeenCalledWith("SN-1", "PN-1", CASE_TYPES.REPAIR_ASSISTANCE);
    });

    it("returns null and skips part lookup for whitespace-only part number", async () => {
      const { result } = renderHook(() =>
        useSerialPartLookup({ caseType: CASE_TYPES.REPAIR_ASSISTANCE })
      );

      const response = await result.current.handlePartSearch("SN-1", "   ");

      expect(response).toBeNull();
      expect(getProductDetails).not.toHaveBeenCalled();
    });

    it("trims part number before service-part fallback on product 404", async () => {
      const notFoundError = new Error("Product details not found.");
      notFoundError.statusCode = 404;
      getProductDetails.mockRejectedValue(notFoundError);
      tryGetServicePartDetails.mockResolvedValue({
        servicePartNumber: "SP-100",
        partDescription: "Service Part",
      });

      const { result } = renderHook(() =>
        useSerialPartLookup({
          caseType: CASE_TYPES.REPAIR_ASSISTANCE,
          enableServicePartFallback: true,
        })
      );

      await act(async () => {
        await result.current.handlePartSearch("", "  SP-100  ");
      });

      expect(tryGetServicePartDetails).toHaveBeenCalledWith("SP-100", CASE_TYPES.REPAIR_ASSISTANCE);
    });
  });
});
