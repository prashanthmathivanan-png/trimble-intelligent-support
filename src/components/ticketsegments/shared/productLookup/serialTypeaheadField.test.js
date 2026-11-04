import { describe, expect, it, vi } from "vitest";
import {
  applySerialTypeaheadField,
  attachSerialTypeahead,
  beginSerialTypeaheadEdit,
  clearSerialMessageWhenEmpty,
  clearSerialSelectionEcho,
  createSerialCommitHandlers,
  isSerialSelectionEcho,
  readAutocompleteTypedValue,
} from "./serialTypeaheadField";

describe("readAutocompleteTypedValue", () => {
  it("prefers the Modus autocomplete detail value", () => {
    expect(
      readAutocompleteTypedValue({
        detail: { target: { value: "604" } },
        target: { value: "other" },
      })
    ).toBe("604");
  });

  it("reads a plain input value", () => {
    expect(readAutocompleteTypedValue({ target: { value: "SN-1" } })).toBe("SN-1");
  });
});

describe("serial selection lock", () => {
  it("treats only the echoed selection as a lock", () => {
    const lockRef = { current: false, ignoreValue: "6041" };
    expect(isSerialSelectionEcho(lockRef, "6041")).toBe(true);
    expect(isSerialSelectionEcho(lockRef, "6042")).toBe(false);
    clearSerialSelectionEcho(lockRef);
    expect(isSerialSelectionEcho(lockRef, "6041")).toBe(false);
  });

  it("commits a picked serial and skips the duplicate Enter", () => {
    vi.useFakeTimers();
    const lockRef = { current: false };
    const commit = vi.fn();
    const { handleItemSelect, handleEnter } = createSerialCommitHandlers(lockRef, commit);

    handleItemSelect({ detail: { inputValue: "6041F00505" } });
    handleEnter();
    vi.runAllTimers();

    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledWith("6041F00505");
    expect(lockRef.ignoreValue).toBe("6041F00505");
    vi.useRealTimers();
  });

  it("commits a selection that only provides detail.value", () => {
    const commit = vi.fn();
    const { handleItemSelect } = createSerialCommitHandlers({ current: false }, commit);

    handleItemSelect({ detail: { value: "6041" } });

    expect(commit).toHaveBeenCalledWith("6041");
  });

  it("commits the current field value when Enter is not a selection echo", () => {
    vi.useFakeTimers();
    const commit = vi.fn();
    const { handleEnter } = createSerialCommitHandlers({ current: false }, commit);

    handleEnter();
    vi.runAllTimers();

    expect(commit).toHaveBeenCalledWith();
    vi.useRealTimers();
  });
});

describe("applySerialTypeaheadField", () => {
  it("closes the menu and keeps the field spinner during a part lookup", () => {
    const field = {};
    const onValueChange = vi.fn();

    applySerialTypeaheadField(field, {
      suggestions: [{ label: "604", value: "604::0" }],
      status: "ready",
      lookupLoading: true,
      onValueChange,
    });

    expect(field.items).toEqual([]);
    expect(field.showSpinner).toBe(false);
    expect(field.shouldCloseMenu).toBe(true);
    expect(field.isLoading).toBe(true);
    expect(field["debounce-ms"]).toBe(0);
    expect(field.onInput).toBeUndefined();

    field.onInputChange({ detail: { target: { value: "6041" } } });
    expect(onValueChange).toHaveBeenCalledWith("6041");
  });
});

describe("clearSerialMessageWhenEmpty", () => {
  it("clears only an empty serial and leaves a typed serial hint in place", () => {
    const clearFieldMessage = vi.fn();

    clearSerialMessageWhenEmpty(clearFieldMessage, "serialNumber", "   ");
    clearSerialMessageWhenEmpty(clearFieldMessage, "serialNumber", "6041");

    expect(clearFieldMessage).toHaveBeenCalledTimes(1);
    expect(clearFieldMessage).toHaveBeenCalledWith("serialNumber");
  });
});

describe("beginSerialTypeaheadEdit", () => {
  it("skips a selection echo", () => {
    const searchSuggestions = vi.fn();
    const typeahead = {
      enterLockRef: { current: false, ignoreValue: "6041" },
      searchSuggestions,
    };

    expect(beginSerialTypeaheadEdit(typeahead, "6041")).toBe(false);
    expect(searchSuggestions).not.toHaveBeenCalled();
  });

  it("clears the lock and searches a real edit", () => {
    const searchSuggestions = vi.fn();
    const setFieldInfo = vi.fn();
    const typeahead = {
      enterLockRef: { current: true, ignoreValue: "6041" },
      searchSuggestions,
    };

    expect(
      beginSerialTypeaheadEdit(typeahead, "6042", { setFieldInfo, fieldId: "serialNumber" })
    ).toBe(true);
    expect(typeahead.enterLockRef.current).toBe(false);
    expect(typeahead.enterLockRef.ignoreValue).toBeUndefined();
    expect(searchSuggestions).toHaveBeenCalledWith("6042");
    expect(setFieldInfo).toHaveBeenCalledWith(
      "serialNumber",
      "Press 'Enter' to search for part numbers"
    );
  });

  it("leaves a too-long serial on the length error instead of the Enter hint", () => {
    const setFieldInfo = vi.fn();

    beginSerialTypeaheadEdit(
      { enterLockRef: { current: false }, searchSuggestions: vi.fn() },
      "a".repeat(256),
      { setFieldInfo, fieldId: "serialNumber" }
    );

    expect(setFieldInfo).not.toHaveBeenCalled();
  });

  it("uses a custom hint and skips it for an empty value or a selection echo", () => {
    const setFieldInfo = vi.fn();
    const typeahead = {
      enterLockRef: { current: false, ignoreValue: "6041" },
      searchSuggestions: vi.fn(),
    };

    beginSerialTypeaheadEdit(typeahead, "6041", {
      setFieldInfo,
      fieldId: "serialNumber",
      message: "Press 'Enter' to validate the serial number",
    });
    beginSerialTypeaheadEdit(
      { enterLockRef: { current: false }, searchSuggestions: vi.fn() },
      "   ",
      { setFieldInfo, fieldId: "serialNumber" }
    );
    beginSerialTypeaheadEdit(
      { enterLockRef: { current: false }, searchSuggestions: vi.fn() },
      "GNSS-1",
      {
        setFieldInfo,
        fieldId: "serialNumberOfTheGNSSReceiver",
        message: "Press 'Enter' to validate the serial number",
      }
    );

    expect(setFieldInfo).toHaveBeenCalledTimes(1);
    expect(setFieldInfo).toHaveBeenCalledWith(
      "serialNumberOfTheGNSSReceiver",
      "Press 'Enter' to validate the serial number"
    );
  });

  it("commits Enter after a mouse selection is edited", () => {
    vi.useFakeTimers();
    const commit = vi.fn();
    const lockRef = { current: false };
    const { handleItemSelect, handleEnter } = createSerialCommitHandlers(lockRef, commit);

    handleItemSelect({ detail: { inputValue: "6041" } });
    beginSerialTypeaheadEdit({ enterLockRef: lockRef, searchSuggestions: vi.fn() }, "6042");
    handleEnter();
    vi.runAllTimers();

    expect(commit).toHaveBeenLastCalledWith();
    expect(commit).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});

describe("attachSerialTypeahead", () => {
  it("shows suggestions and commits a picked serial", () => {
    vi.useFakeTimers();
    const field = {};
    const commit = vi.fn();
    const onValueChange = vi.fn();
    const typeahead = {
      items: [{ label: "604", value: "604::0" }],
      status: "ready",
      enterLockRef: { current: false },
    };

    attachSerialTypeahead(field, typeahead, {
      commit,
      onValueChange,
      onIconClick: vi.fn(),
    });

    expect(field.items).toEqual(typeahead.items);
    expect(field["debounce-ms"]).toBe(0);
    expect(field.onIconClick).toBeTypeOf("function");

    field.onItemSelect({ detail: { inputValue: "604" } });
    field.onEnterClick();
    vi.runAllTimers();

    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledWith("604");
    vi.useRealTimers();
  });
});
