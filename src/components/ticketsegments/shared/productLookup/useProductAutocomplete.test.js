import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { resetAutocompleteSessionCache } from "./autocompleteResultCache";
import { useProductAutocomplete } from "./useProductAutocomplete";
import {
  AUTOCOMPLETE_LIMIT_NOTICE,
  AUTOCOMPLETE_LIMIT_NOTICE_VALUE,
} from "../../../common/FormSectionAutocomplete/autocompleteLimitNotice";

const createDeferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("useProductAutocomplete", () => {
  beforeEach(() => {
    resetAutocompleteSessionCache();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not call the API for fewer than 3 characters", async () => {
    const search = vi.fn();
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("04");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(search).not.toHaveBeenCalled();
    expect(result.current.status).toBe("too-short");
    expect(result.current.items).toEqual([]);
  });

  it("debounces and sends the raw term after 3 characters", async () => {
    const search = vi.fn().mockResolvedValue([{ label: "6041F00505", value: "6041F00505::0" }]);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions(" 604");
      result.current.searchSuggestions(" 6041");
    });

    expect(search).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(299);
    });
    expect(search).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith(
      " 6041",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
    expect(result.current.status).toBe("ready");
    expect(result.current.items).toHaveLength(1);
  });

  it("adds a top-20 notice after a full result page", async () => {
    const matches = Array.from({ length: 20 }, (_, index) => ({
      label: `SN-${index}`,
      value: `SN-${index}::${index}`,
    }));
    const search = vi.fn().mockResolvedValue(matches);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("SN1");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.items).toHaveLength(21);
    expect(result.current.items.at(-1)).toMatchObject({
      value: AUTOCOMPLETE_LIMIT_NOTICE_VALUE,
      label: "SN1",
      disabled: true,
      menuLabel: AUTOCOMPLETE_LIMIT_NOTICE,
    });
  });

  it("does not add a top-20 notice when fewer matches return", async () => {
    const search = vi.fn().mockResolvedValue([{ label: "SN-1", value: "SN-1::0" }]);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("SN1");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.items).toEqual([{ label: "SN-1", value: "SN-1::0" }]);
  });

  it("treats an empty 200 as no matches", async () => {
    const search = vi.fn().mockResolvedValue([]);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("041");
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.status).toBe("empty");
    expect(result.current.errorMessage).toBe("");
  });

  it("aborts the previous request and ignores its result", async () => {
    const first = createDeferred();
    const second = createDeferred();
    const search = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("604");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    const firstSignal = search.mock.calls[0][1].signal;

    act(() => {
      result.current.searchSuggestions("6041");
    });

    expect(firstSignal.aborted).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    await act(async () => {
      first.resolve([{ label: "stale", value: "stale::0" }]);
      second.resolve([{ label: "fresh", value: "fresh::0" }]);
      await Promise.resolve();
    });

    expect(result.current.items).toEqual([{ label: "fresh", value: "fresh::0" }]);
  });

  it("keeps the last good list when the server fails", async () => {
    const serverError = new Error("Server error occurred");
    serverError.statusCode = 500;
    const search = vi
      .fn()
      .mockResolvedValueOnce([{ label: "6041F00505", value: "6041F00505::0" }])
      .mockRejectedValueOnce(serverError);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("604");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.searchSuggestions("6041");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.items).toEqual([{ label: "6041F00505", value: "6041F00505::0" }]);
    expect(result.current.errorMessage).toBe("");
    expect(result.current.status).toBe("ready");
  });

  it("does not show a field error when the suggestion search fails", async () => {
    const badRequest = new Error("Bad request");
    badRequest.statusCode = 400;
    const search = vi.fn().mockRejectedValue(badRequest);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("604");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.errorMessage).toBe("");
    expect(result.current.items).toEqual([]);
    expect(result.current.status).toBe("idle");
  });

  it("reuses a successful result without calling the API again", async () => {
    const search = vi.fn().mockResolvedValue([{ label: "6041F00505", value: "6041F00505::0" }]);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("604");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.searchSuggestions("604");
    });

    expect(search).toHaveBeenCalledTimes(1);
    expect(result.current.items).toEqual([{ label: "6041F00505", value: "6041F00505::0" }]);
    expect(result.current.status).toBe("ready");
  });

  it("reuses a successful result after the first field unmounts", async () => {
    const search = vi.fn().mockResolvedValue([{ label: "123", value: "123::0" }]);
    const first = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      first.result.current.searchSuggestions("123");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    first.unmount();

    const second = renderHook(() => useProductAutocomplete({ search }));
    act(() => {
      second.result.current.searchSuggestions("123");
    });

    expect(search).toHaveBeenCalledTimes(1);
    expect(second.result.current.status).toBe("ready");
    expect(second.result.current.items).toEqual([{ label: "123", value: "123::0" }]);
  });

  it("reuses an empty successful result", async () => {
    const search = vi.fn().mockResolvedValue([]);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("041");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.searchSuggestions("041");
    });

    expect(search).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("empty");
  });

  it("does not cache an aborted result", async () => {
    const first = createDeferred();
    const search = vi
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce([{ label: "other", value: "other::0" }])
      .mockResolvedValueOnce([{ label: "6041F00505", value: "6041F00505::0" }]);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("604");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.searchSuggestions("6041");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
      first.resolve([{ label: "stale", value: "stale::0" }]);
      await Promise.resolve();
    });

    act(() => {
      result.current.searchSuggestions("604");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(search).toHaveBeenCalledTimes(3);
    expect(search.mock.calls[2][0]).toBe("604");
    expect(result.current.items).toEqual([{ label: "6041F00505", value: "6041F00505::0" }]);
  });

  it("does not cache a failed search", async () => {
    const serverError = new Error("Server error occurred");
    serverError.statusCode = 500;
    const search = vi
      .fn()
      .mockRejectedValueOnce(serverError)
      .mockResolvedValueOnce([{ label: "6041F00505", value: "6041F00505::0" }]);
    const { result } = renderHook(() => useProductAutocomplete({ search }));

    act(() => {
      result.current.searchSuggestions("604");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    act(() => {
      result.current.searchSuggestions("604");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(search).toHaveBeenCalledTimes(2);
    expect(result.current.items).toEqual([{ label: "6041F00505", value: "6041F00505::0" }]);
  });

  it("does not search again after it is disabled", async () => {
    const search = vi.fn().mockResolvedValue([]);
    const { result, rerender } = renderHook(
      ({ enabled }) => useProductAutocomplete({ search, enabled }),
      { initialProps: { enabled: true } }
    );

    rerender({ enabled: false });

    act(() => {
      result.current.searchSuggestions("6041");
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(search).not.toHaveBeenCalled();
  });
});
