import { renderHook } from "@testing-library/react";
import { useContactDraftLoader } from "./useContactDraftLoader";

describe("useContactDraftLoader", () => {
  const buildParams = (overrides = {}) => ({
    isDraft: true,
    draftData: {
      contact: "Jane Doe",
      contactInfo: "jane@acme.com",
      distributionPartner: "Acme",
      distributionPartnerAccountId: "PARTNER-123",
      distributionPartnerInfo: "123 Main St",
    },
    draftLoadingStatus: { done: false, contact: false, problem: true },
    markSectionAsLoaded: vi.fn(),
    setFormValues: vi.fn(),
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hydrates contact fields and marks the section as loaded", () => {
    const params = buildParams();

    renderHook(() => useContactDraftLoader(params));

    const formUpdater = params.setFormValues.mock.calls[0][0];
    expect(formUpdater({})).toEqual({
      contact: "Jane Doe",
      contactInfo: "jane@acme.com",
      distributionPartner: "Acme",
      distributionPartnerAccountId: "PARTNER-123",
      distributionPartnerInfo: "123 Main St",
      partnerReferenceNumber: "",
    });
    expect(params.markSectionAsLoaded).toHaveBeenCalledWith("contact");
    expect(params.markSectionAsLoaded).toHaveBeenCalledWith("done");
  });

  it("does not hydrate when isDraft is false", () => {
    const params = buildParams({ isDraft: false });

    renderHook(() => useContactDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when draftData is missing", () => {
    const params = buildParams({ draftData: null });

    renderHook(() => useContactDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when draft loading is already done", () => {
    const params = buildParams({
      draftLoadingStatus: { done: true, contact: false, problem: true },
    });

    renderHook(() => useContactDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when contact has already been loaded", () => {
    const params = buildParams({
      draftLoadingStatus: { done: false, contact: true, problem: true },
    });

    renderHook(() => useContactDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("hydrates partnerReferenceNumber from draft contact section", () => {
    const params = buildParams({
      draftData: {
        ...buildParams().draftData,
        partnerReferenceNumber: "REF-456",
      },
    });

    renderHook(() => useContactDraftLoader(params));

    const formUpdater = params.setFormValues.mock.calls[0][0];
    expect(formUpdater({})).toMatchObject({ partnerReferenceNumber: "REF-456" });
  });

  it("does not map partnerCRMCase; expects partnerReferenceNumber from draft mapper", () => {
    const params = buildParams({
      draftData: {
        ...buildParams().draftData,
        partnerCRMCase: "CRM-789",
      },
    });

    renderHook(() => useContactDraftLoader(params));

    const formUpdater = params.setFormValues.mock.calls[0][0];
    expect(formUpdater({})).toMatchObject({ partnerReferenceNumber: "" });
  });

  it("does not hydrate until problem has loaded", () => {
    const params = buildParams({
      draftLoadingStatus: { done: false, contact: false, problem: false },
    });

    renderHook(() => useContactDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });
});
