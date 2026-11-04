import { renderHook } from "@testing-library/react";
import { useBasicInformationDraftLoader } from "./useBasicInformationDraftLoader";

describe("useBasicInformationDraftLoader", () => {
  const buildParams = (overrides = {}) => ({
    isDraft: true,
    draftData: { businessSector: "Geospatial", coreApplication: "Survey" },
    draftLoadingStatus: { done: false, basicInformation: false },
    markSectionAsLoaded: vi.fn(),
    handleDraftBusinessSectorChange: vi.fn(),
    isCatalogLoading: false,
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hydrates business sector and marks the section as loaded", () => {
    const params = buildParams();

    renderHook(() => useBasicInformationDraftLoader(params));

    expect(params.handleDraftBusinessSectorChange).toHaveBeenCalledWith(
      "Geospatial",
      "Survey",
      params.markSectionAsLoaded
    );
  });

  it("does not hydrate when isDraft is false", () => {
    const params = buildParams({ isDraft: false });

    renderHook(() => useBasicInformationDraftLoader(params));

    expect(params.handleDraftBusinessSectorChange).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when draftData is missing", () => {
    const params = buildParams({ draftData: null });

    renderHook(() => useBasicInformationDraftLoader(params));

    expect(params.handleDraftBusinessSectorChange).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when draft loading is already done", () => {
    const params = buildParams({ draftLoadingStatus: { done: true } });

    renderHook(() => useBasicInformationDraftLoader(params));

    expect(params.handleDraftBusinessSectorChange).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when basicInformation has already been loaded", () => {
    const params = buildParams({ draftLoadingStatus: { basicInformation: true } });

    renderHook(() => useBasicInformationDraftLoader(params));

    expect(params.handleDraftBusinessSectorChange).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });
});
