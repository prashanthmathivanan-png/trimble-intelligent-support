import { describe, it, expect, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useBasicInformationForm } from "./BasicInformationUtils";

const buildFields = () => [
  { id: "businessSector", type: "select" },
  { id: "coreApplication", type: "select" },
];

describe("useBasicInformationForm", () => {
  const buildState = (overrides = {}) => ({
    formValues: {
      businessSector: "",
      coreApplication: "",
      ...overrides,
    },
    coreApplicationOptions: [],
  });

  it("attaches handlers to every field", () => {
    const { result } = renderHook(() =>
      useBasicInformationForm(
        buildState(),
        { setFormValues: vi.fn(), setCoreApplicationOptions: vi.fn() },
        buildFields()
      )
    );
    const { fields } = result.current;
    expect(fields.find((f) => f.id === "businessSector").onInputChange).toBeTypeOf("function");
    expect(fields.find((f) => f.id === "coreApplication").onInputChange).toBeTypeOf("function");
  });

  it("handleInputChange updates the named field", () => {
    const setFormValues = vi.fn();
    const { result } = renderHook(() =>
      useBasicInformationForm(
        buildState(),
        { setFormValues, setCoreApplicationOptions: vi.fn() },
        buildFields()
      )
    );
    result.current.handlers.handleBusinessSectorChange({
      target: { name: "businessSector", value: "Geospatial" },
    });
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({})).toEqual({
      businessSector: "Geospatial",
      businessSectorValue: "Geospatial",
      coreApplication: "",
      coreApplicationValue: "",
      catalogId: "",
      recordTypeId: "",
    });
  });

  it("handleBusinessSectorChange clears coreApplication", () => {
    const setFormValues = vi.fn();
    const setCoreApplicationOptions = vi.fn();
    const { result } = renderHook(() =>
      useBasicInformationForm(
        buildState(),
        { setFormValues, setCoreApplicationOptions },
        buildFields()
      )
    );
    result.current.handlers.handleBusinessSectorChange({
      detail: { target: { value: "Geospatial" } },
    });
    expect(setCoreApplicationOptions).toHaveBeenCalled();
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({})).toEqual({
      businessSector: "Geospatial",
      businessSectorValue: "Geospatial",
      coreApplication: "",
      coreApplicationValue: "",
      catalogId: "",
      recordTypeId: "",
    });
  });

  it("handleCoreApplicationChange updates coreApplication", () => {
    const setFormValues = vi.fn();
    const { result } = renderHook(() =>
      useBasicInformationForm(
        buildState({ businessSector: "Geospatial" }),
        { setFormValues, setCoreApplicationOptions: vi.fn() },
        buildFields()
      )
    );
    result.current.handlers.handleCoreApplicationChange({
      detail: { target: { value: "Survey" } },
    });
    const updater = setFormValues.mock.calls[0][0];
    expect(updater({})).toEqual({
      businessSector: "Geospatial",
      businessSectorValue: "Geospatial",
      coreApplication: "Survey",
      coreApplicationValue: "Survey",
      catalogId: "",
      recordTypeId: "",
    });
  });

  it("uses catalog items for Channel and Business Area selection", () => {
    const setFormValues = vi.fn();
    const setCoreApplicationOptions = vi.fn();
    const catalogItems = [
      {
        catalogId: "c-geo-survey",
        businessSectorLabel: "Geospatial",
        businessSectorValue: "GEO",
        coreApplicationLabel: "Survey",
        coreApplicationValue: "SURVEY",
        recordTypeId: "rt-survey",
      },
      {
        catalogId: "c-geo-mgis",
        businessSectorLabel: "Geospatial",
        businessSectorValue: "GEO",
        coreApplicationLabel: "MGIS",
        coreApplicationValue: "MGIS",
        recordTypeId: "rt-mgis",
      },
    ];
    const { result } = renderHook(() =>
      useBasicInformationForm(
        { ...buildState({ businessSector: "Geospatial" }), catalogItems },
        { setFormValues, setCoreApplicationOptions },
        buildFields()
      )
    );

    result.current.handlers.handleBusinessSectorChange({
      detail: { target: { value: "Geospatial" } },
    });
    expect(setCoreApplicationOptions).toHaveBeenCalledWith([
      { label: "", value: "" },
      { label: "Survey", value: "Survey" },
      { label: "MGIS", value: "MGIS" },
    ]);

    result.current.handlers.handleCoreApplicationChange({
      detail: { target: { value: "Survey" } },
    });
    const updater = setFormValues.mock.calls[1][0];
    expect(updater({})).toEqual({
      businessSector: "Geospatial",
      businessSectorValue: "GEO",
      coreApplication: "Survey",
      coreApplicationValue: "SURVEY",
      catalogId: "c-geo-survey",
      recordTypeId: "rt-survey",
    });
  });

  it("keeps handleDraftBusinessSectorChange identity stable when catalogItems are unchanged", () => {
    const setFormValues = vi.fn();
    const setCoreApplicationOptions = vi.fn();
    const catalogItems = [];
    const { result, rerender } = renderHook(
      ({ state }) =>
        useBasicInformationForm(state, { setFormValues, setCoreApplicationOptions }, buildFields()),
      {
        initialProps: {
          state: { ...buildState(), catalogItems },
        },
      }
    );

    const firstHandler = result.current.handlers.handleDraftBusinessSectorChange;
    rerender({
      state: {
        ...buildState({ businessSector: "Geospatial" }),
        catalogItems,
      },
    });

    expect(result.current.handlers.handleDraftBusinessSectorChange).toBe(firstHandler);
  });

  it("uses saved case values as select options when viewing case data", () => {
    const { result } = renderHook(() =>
      useBasicInformationForm(
        {
          ...buildState({
            businessSector: "Trimble Advanced Positioning",
            coreApplication: "Real time networks",
          }),
          isCaseData: true,
          isCatalogLoading: true,
          catalogItems: [{ catalogId: "should-not-be-used" }],
        },
        { setFormValues: vi.fn(), setCoreApplicationOptions: vi.fn() },
        buildFields()
      )
    );

    const businessSector = result.current.fields.find((f) => f.id === "businessSector");
    const coreApplication = result.current.fields.find((f) => f.id === "coreApplication");

    expect(businessSector.options).toEqual([
      { label: "Trimble Advanced Positioning", value: "Trimble Advanced Positioning" },
    ]);
    expect(coreApplication.options).toEqual([
      { label: "Real time networks", value: "Real time networks" },
    ]);
    expect(businessSector.isLoading).toBe(false);
    expect(coreApplication.isLoading).toBe(false);
    expect(businessSector.autoOpen).toBe(false);
    expect(coreApplication.autoOpen).toBe(false);
  });
});
