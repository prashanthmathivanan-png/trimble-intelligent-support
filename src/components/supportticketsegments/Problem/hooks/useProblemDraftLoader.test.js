import { renderHook, waitFor } from "@testing-library/react";
import { useProblemDraftLoader } from "./useProblemDraftLoader";

describe("useProblemDraftLoader", () => {
  const buildParams = (overrides = {}) => ({
    isDraft: true,
    draftData: {
      subject: "Issue",
      description: "More details",
      attachments: [{ name: "photo.png" }],
      serialNumber: "SN-1",
      partNumber: "PN-1",
      productName: "Receiver",
    },
    draftLoadingStatus: { done: false, problem: false, basicInformation: true },
    markSectionAsLoaded: vi.fn(),
    setFormValues: vi.fn(),
    setDisabledFields: vi.fn(),
    handleDraftSerialNumberBlur: vi.fn(),
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hydrates problem fields and marks the section as loaded", async () => {
    const params = buildParams();

    renderHook(() => useProblemDraftLoader(params));

    const formUpdater = params.setFormValues.mock.calls[0][0];
    expect(formUpdater({})).toEqual(
      expect.objectContaining({
        subject: "Issue",
        description: "More details",
        isLicensingIssue: "no",
        files: [{ name: "photo.png" }],
        serialNumber: "SN-1",
        productName: "Receiver",
      })
    );

    expect(params.handleDraftSerialNumberBlur).toHaveBeenCalledWith("SN-1", "PN-1");
    await waitFor(() => {
      expect(params.setDisabledFields).toHaveBeenCalled();
    });
    const disabledUpdater = params.setDisabledFields.mock.calls[0][0];
    expect(disabledUpdater({})).toEqual({ partNumber: false });
    expect(params.markSectionAsLoaded).toHaveBeenCalledWith("problem");
  });

  it("marks problem as loaded only after draft serial validation resolves", async () => {
    let resolveDraftValidation;
    const params = buildParams({
      handleDraftSerialNumberBlur: vi.fn(
        () =>
          new Promise((resolve) => {
            resolveDraftValidation = resolve;
          })
      ),
    });

    renderHook(() => useProblemDraftLoader(params));

    expect(params.handleDraftSerialNumberBlur).toHaveBeenCalledWith("SN-1", "PN-1");
    expect(params.markSectionAsLoaded).not.toHaveBeenCalledWith("problem");

    resolveDraftValidation();

    await waitFor(() => {
      expect(params.markSectionAsLoaded).toHaveBeenCalledWith("problem");
    });
  });

  it("validates provided device serial fields in parallel before marking loaded", async () => {
    let resolveDataCollector;
    let resolveTotalStation;
    let resolveGnss;
    const handleDraftSerialFieldBlur = vi.fn((field) => {
      if (field === "serialNumberOfTheDataCollector") {
        return new Promise((resolve) => {
          resolveDataCollector = resolve;
        });
      }
      if (field === "serialNumberOfTheTotalStation") {
        return new Promise((resolve) => {
          resolveTotalStation = resolve;
        });
      }
      return new Promise((resolve) => {
        resolveGnss = resolve;
      });
    });
    const params = buildParams({
      draftData: {
        subject: "Issue",
        description: "Details",
        serialNumberOfTheDataCollector: "DC-1",
        serialNumberOfTheTotalStation: "TS-1",
        serialNumberOfTheGNSSReceiver: "GNSS-1",
      },
      handleDraftSerialNumberBlur: vi.fn().mockResolvedValue(undefined),
      handleDraftSerialFieldBlur,
    });

    renderHook(() => useProblemDraftLoader(params));

    await waitFor(() => {
      expect(handleDraftSerialFieldBlur).toHaveBeenCalledTimes(3);
    });
    expect(handleDraftSerialFieldBlur).toHaveBeenCalledWith(
      "serialNumberOfTheDataCollector",
      "DC-1"
    );
    expect(handleDraftSerialFieldBlur).toHaveBeenCalledWith(
      "serialNumberOfTheTotalStation",
      "TS-1"
    );
    expect(handleDraftSerialFieldBlur).toHaveBeenCalledWith(
      "serialNumberOfTheGNSSReceiver",
      "GNSS-1"
    );
    expect(params.markSectionAsLoaded).not.toHaveBeenCalledWith("problem");

    resolveDataCollector();
    resolveTotalStation();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalledWith("problem");

    resolveGnss();
    await waitFor(() => {
      expect(params.markSectionAsLoaded).toHaveBeenCalledWith("problem");
    });
  });

  it("skips device serial fields that are empty in the draft", async () => {
    const handleDraftSerialFieldBlur = vi.fn().mockResolvedValue(undefined);
    const params = buildParams({
      draftData: {
        subject: "Issue",
        description: "Details",
        serialNumberOfTheDataCollector: "DC-1",
        serialNumberOfTheTotalStation: "",
        serialNumberOfTheGNSSReceiver: undefined,
      },
      handleDraftSerialNumberBlur: vi.fn().mockResolvedValue(undefined),
      handleDraftSerialFieldBlur,
    });

    renderHook(() => useProblemDraftLoader(params));

    await waitFor(() => {
      expect(params.markSectionAsLoaded).toHaveBeenCalledWith("problem");
    });
    expect(handleDraftSerialFieldBlur).toHaveBeenCalledTimes(1);
    expect(handleDraftSerialFieldBlur).toHaveBeenCalledWith(
      "serialNumberOfTheDataCollector",
      "DC-1"
    );
  });

  it("marks problem as loaded after device serial validation even when a field fails", async () => {
    const handleDraftSerialFieldBlur = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error("unexpected"));
    const params = buildParams({
      draftData: {
        subject: "Issue",
        description: "Details",
        serialNumberOfTheTotalStation: "BAD-SN",
        serialNumberOfTheGNSSReceiver: "GNSS-1",
      },
      handleDraftSerialNumberBlur: vi.fn().mockResolvedValue(undefined),
      handleDraftSerialFieldBlur,
    });

    renderHook(() => useProblemDraftLoader(params));

    await waitFor(() => {
      expect(handleDraftSerialFieldBlur).toHaveBeenCalledWith(
        "serialNumberOfTheTotalStation",
        "BAD-SN"
      );
      expect(handleDraftSerialFieldBlur).toHaveBeenCalledWith(
        "serialNumberOfTheGNSSReceiver",
        "GNSS-1"
      );
      expect(params.markSectionAsLoaded).toHaveBeenCalledWith("problem");
    });
  });

  it("disables partNumber when the draft has no serial number", async () => {
    const params = buildParams({
      draftData: { subject: "Issue", description: "Details", attachments: [] },
    });

    renderHook(() => useProblemDraftLoader(params));

    await waitFor(() => {
      expect(params.setDisabledFields).toHaveBeenCalled();
    });
    const disabledUpdater = params.setDisabledFields.mock.calls[0][0];
    expect(disabledUpdater({})).toEqual({ partNumber: true });
  });

  it("does not hydrate when isDraft is false", () => {
    const params = buildParams({ isDraft: false });

    renderHook(() => useProblemDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when draftData is missing", () => {
    const params = buildParams({ draftData: null });

    renderHook(() => useProblemDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when draft loading is already done", () => {
    const params = buildParams({
      draftLoadingStatus: { done: true, problem: false, basicInformation: true },
    });

    renderHook(() => useProblemDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate when problem has already been loaded", () => {
    const params = buildParams({
      draftLoadingStatus: { done: false, problem: true, basicInformation: true },
    });

    renderHook(() => useProblemDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });

  it("does not hydrate until basicInformation has loaded", () => {
    const params = buildParams({
      draftLoadingStatus: { done: false, problem: false, basicInformation: false },
    });

    renderHook(() => useProblemDraftLoader(params));

    expect(params.setFormValues).not.toHaveBeenCalled();
    expect(params.markSectionAsLoaded).not.toHaveBeenCalled();
  });
});
