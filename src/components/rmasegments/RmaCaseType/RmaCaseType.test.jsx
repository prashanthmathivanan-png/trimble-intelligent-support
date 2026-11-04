import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import RmaCaseType from "./RmaCaseType";
import { CASE_TYPES } from "../../../enums/caseTypes";
import { rmaCaseTypeGridFields } from "./data/RmaCaseTypeGridFields";

const mockAddToast = vi.fn();
vi.mock("../../../providers/useNotifications", () => ({
  useNotifications: () => ({ addToast: mockAddToast }),
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ number, name, description }) => (
    <div data-testid="form-section-header" data-number={number} data-description={description}>
      {name}
    </div>
  ),
}));

vi.mock("../../common/FormSectionInfoCard/FormSectionInfoCard", () => ({
  default: ({ title, description, variant, icon, customClass }) => (
    <div
      data-testid="form-section-info-card"
      data-variant={variant}
      data-icon={icon}
      className={customClass}
    >
      {title && <h3>{title}</h3>}
      {description && <p>{description}</p>}
    </div>
  ),
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  renderField: ({ field, isDisabled, formValues }) => (
    <div
      data-testid={`rendered-field-${field.id}`}
      data-disabled={isDisabled}
      data-type={field.type}
      data-value={String(formValues[field.id])}
      aria-label={field.label}
    >
      {field.label}
    </div>
  ),
  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],
    getGridRowClassName: () => "grid-row",
    getFieldClassName: () => "grid-field",
  }),
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  filterVisibleFields: (fields) => fields.filter((f) => f.showWhen !== false),
  applyMatrixBehaviors: (fields) => fields.map((f) => ({ ...f, showWhen: true })),
  updateFieldsById: (fields, updates) =>
    fields.map((field) => {
      const updated = { ...field };
      updates[field.id]?.(updated);
      return updated;
    }),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: vi.fn(),
    setFieldInvalid: vi.fn(),
    setFieldMessage: vi.fn(),
    requiredFieldIds: ["outOfBoxFailure"],
  }),
}));

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

const mockUseRmaCaseTypeForm = vi.fn();

vi.mock("./utils/RmaCaseTypeUtils", async () => {
  const actual = await vi.importActual("./utils/RmaCaseTypeUtils");
  return {
    ...actual,
    useRmaCaseTypeForm: (...args) => mockUseRmaCaseTypeForm(...args),
  };
});

describe("RmaCaseType", () => {
  const send = vi.fn();

  const buildMachineState = (
    formData = {},
    sectionStatus = { rmaCaseType: { isDisabled: false } }
  ) => ({
    context: {
      formData: {
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        ...formData,
      },
      sectionStatus,
    },
  });

  const mockResolveCaseType = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseRmaCaseTypeForm.mockReturnValue({
      fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
      handlers: { handleOutOfBoxFailureChange: vi.fn(), handleSelectedCaseTypeChange: vi.fn() },
      resolveCaseType: mockResolveCaseType,
      applyMisshipmentSelection: vi.fn(),
      applyUpgradeSelection: vi.fn(),
      applySalesReturnSelection: vi.fn(),
      invalidatePendingResolutions: vi.fn(),
      isResolving: false,
    });
  });

  it("renders the case type select and the OOB radio", () => {
    render(<RmaCaseType send={send} isDisabled={false} machineState={buildMachineState()} />);

    expect(screen.getByTestId("form-section-header")).toHaveTextContent("Request type");
    expect(screen.getByTestId("rendered-field-selectedCaseType")).toHaveTextContent("Request");
    expect(screen.getByTestId("rendered-field-outOfBoxFailure")).toBeInTheDocument();
    expect(screen.queryByTestId("form-section-info-card")).not.toBeInTheDocument();
  });

  it("starts with an empty Request selection on first create even when route caseType is RMA Repair", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        caseType={CASE_TYPES.RMA_REPAIR}
        machineState={buildMachineState({
          rmaProductInformation: {
            availableCaseTypes: [{ caseType: CASE_TYPES.RMA_REPAIR }],
            partServiceType: "Repair",
          },
        })}
      />
    );

    expect(screen.getByTestId("rendered-field-selectedCaseType")).toHaveAttribute("data-value", "");
  });

  it("includes Misshipment in request options from the saved selection on case view", () => {
    // Case view maps selectedCaseType but does not hydrate availableCaseTypes.
    render(
      <RmaCaseType
        send={send}
        isDisabled={true}
        machineState={buildMachineState({
          isCaseData: true,
          rmaCaseType: {
            selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          },
          rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT },
        })}
      />
    );

    expect(mockUseRmaCaseTypeForm).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        caseTypeOptions: expect.arrayContaining([
          expect.objectContaining({ value: CASE_TYPES.RMA_MISSHIPMENT, label: "Misshipment" }),
        ]),
      })
    );
  });

  it("does not add Misshipment from selection alone during create/draft", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          rmaCaseType: {
            selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          },
          rmaProductInformation: {},
        })}
      />
    );

    const optionsArg = mockUseRmaCaseTypeForm.mock.calls.at(-1)?.[5]?.caseTypeOptions || [];
    expect(optionsArg).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ value: CASE_TYPES.RMA_MISSHIPMENT })])
    );
  });

  it("includes Tech Upgrade in request options from the saved selection on case view", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={true}
        machineState={buildMachineState({
          isCaseData: true,
          rmaCaseType: {
            selectedCaseType: CASE_TYPES.RMA_UPGRADE,
            resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
          },
          rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_UPGRADE },
        })}
      />
    );

    expect(mockUseRmaCaseTypeForm).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        caseTypeOptions: expect.arrayContaining([
          expect.objectContaining({ value: CASE_TYPES.RMA_UPGRADE, label: "Tech Upgrade" }),
        ]),
      })
    );
  });

  it("includes Sales Return in request options from the saved selection on case view", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={true}
        machineState={buildMachineState({
          isCaseData: true,
          rmaCaseType: {
            selectedCaseType: CASE_TYPES.RMA_SALES_RETURN,
            resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN,
          },
          rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN },
        })}
      />
    );

    expect(mockUseRmaCaseTypeForm).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        caseTypeOptions: expect.arrayContaining([
          expect.objectContaining({ value: CASE_TYPES.RMA_SALES_RETURN, label: "Sales Return" }),
        ]),
      })
    );
  });

  it("does not add Sales Return from selection alone during create/draft", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          rmaCaseType: {
            selectedCaseType: CASE_TYPES.RMA_SALES_RETURN,
            resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN,
          },
          rmaProductInformation: {},
        })}
      />
    );

    const optionsArg = mockUseRmaCaseTypeForm.mock.calls.at(-1)?.[5]?.caseTypeOptions || [];
    expect(optionsArg).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ value: CASE_TYPES.RMA_SALES_RETURN })])
    );
  });

  it("shows the Replace Eligible alert when DOA is reconciled as Replacement", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          rmaProductInformation: { doaReconciled: true },
          rmaCaseType: {
            outOfBoxFailure: true,
            resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
            baseCaseType: CASE_TYPES.RMA_REPAIR,
            doaFlipped: true,
          },
        })}
      />
    );

    const card = screen.getByTestId("form-section-info-card");
    expect(card).toBeInTheDocument();
    expect(card).toHaveAttribute("data-variant", "success");
    expect(card).toHaveAttribute("data-icon", "check_circle");
    expect(screen.getByText("Replace Eligible")).toBeInTheDocument();
    expect(
      screen.getByText("Your device meets the initial criteria for replacement.")
    ).toBeInTheDocument();
  });

  it("shows the Repair Eligible alert when DOA is reconciled as Repair without a flip", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          rmaProductInformation: { doaReconciled: true },
          rmaCaseType: {
            outOfBoxFailure: true,
            resolvedCaseType: CASE_TYPES.RMA_REPAIR,
            baseCaseType: CASE_TYPES.RMA_REPAIR,
            doaFlipped: false,
          },
        })}
      />
    );

    expect(screen.getByTestId("form-section-info-card")).toBeInTheDocument();
    expect(screen.getByText("Repair Eligible")).toBeInTheDocument();
    expect(
      screen.getByText("Your device meets the initial criteria for service.")
    ).toBeInTheDocument();
  });

  it("does not show the eligibility alert before DOA reconciliation completes", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          rmaProductInformation: { doaReconciled: false },
          rmaCaseType: {
            outOfBoxFailure: true,
            resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          },
        })}
      />
    );

    expect(screen.queryByTestId("form-section-info-card")).not.toBeInTheDocument();
  });

  it("does not show the eligibility alert while DOA resolution is in flight", () => {
    mockUseRmaCaseTypeForm.mockReturnValue({
      fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
      handlers: { handleOutOfBoxFailureChange: vi.fn() },
      resolveCaseType: mockResolveCaseType,
      isResolving: true,
    });

    render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          rmaProductInformation: { doaReconciled: true },
          rmaCaseType: {
            outOfBoxFailure: true,
            resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
          },
        })}
      />
    );

    expect(screen.queryByTestId("form-section-info-card")).not.toBeInTheDocument();
  });

  it("emits an UPDATE event for its own section on mount", () => {
    render(<RmaCaseType send={send} isDisabled={false} machineState={buildMachineState()} />);

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: "UPDATE", section: "rmaCaseType" })
    );
  });

  it("restores persisted problem types so a remounted misshipment stays valid", () => {
    const problemTypeOptions = [{ label: "Damaged Shipment", value: "Damaged Shipment" }];

    render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          rmaCaseType: {
            selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            problemTypesLoaded: true,
            problemTypeOptions,
          },
        })}
      />
    );

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "UPDATE",
        section: "rmaCaseType",
        data: expect.objectContaining({
          selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          problemTypesLoaded: true,
          problemTypeOptions,
        }),
      })
    );
  });

  describe("draft reopen", () => {
    it("does nothing until ProductInformation's own draft-loading effect has completed", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState()}
          isDraft
          draftData={{ outOfBoxFailure: true, resolvedCaseType: CASE_TYPES.RMA_REPAIR }}
          draftLoadingStatus={{ rmaProductInformation: false }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(mockResolveCaseType).not.toHaveBeenCalled();
      expect(markSectionAsLoaded).not.toHaveBeenCalled();
    });

    it("re-resolves against the freshly refetched rmaProductInformation once it is ready", async () => {
      mockResolveCaseType.mockResolvedValue({
        resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        resolvedRequestReasons: ["Part Failure"],
      });
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [{ caseType: CASE_TYPES.RMA_REPAIR }],
              resolvedCaseType: CASE_TYPES.RMA_REPAIR,
            },
          })}
          isDraft
          draftData={{ outOfBoxFailure: true, resolvedCaseType: CASE_TYPES.RMA_REPAIR }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockResolveCaseType).toHaveBeenCalledWith(true, CASE_TYPES.RMA_REPAIR, {
          silent: true,
          persistedResolvedCaseType: CASE_TYPES.RMA_REPAIR,
        });
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
      expect(mockAddToast).not.toHaveBeenCalled();
    });

    it("notifies the user when re-resolution flips the persisted classification", async () => {
      mockResolveCaseType.mockResolvedValue({
        resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
        resolvedRequestReasons: ["Accidental Damage"],
      });
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [{ caseType: CASE_TYPES.RMA_REPAIR }],
              resolvedCaseType: CASE_TYPES.RMA_REPAIR,
            },
          })}
          isDraft
          draftData={{ outOfBoxFailure: true, resolvedCaseType: CASE_TYPES.RMA_REPAIR }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith("info", expect.stringContaining("Replace"));
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
    });

    it("refetches problem types when reopening a misshipment draft", async () => {
      const markSectionAsLoaded = vi.fn();
      const mockApplyMisshipmentSelection = vi.fn();
      mockUseRmaCaseTypeForm.mockReturnValue({
        fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
        handlers: { handleOutOfBoxFailureChange: vi.fn(), handleSelectedCaseTypeChange: vi.fn() },
        resolveCaseType: mockResolveCaseType,
        applyMisshipmentSelection: mockApplyMisshipmentSelection,
        isResolving: false,
      });

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [{ caseType: CASE_TYPES.RMA_MISSHIPMENT }],
            },
          })}
          isDraft
          draftData={{
            selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockApplyMisshipmentSelection).toHaveBeenCalledWith(CASE_TYPES.RMA_MISSHIPMENT, {
          preserveProblem: true,
          silent: true,
        });
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
      expect(mockResolveCaseType).not.toHaveBeenCalled();
    });

    it("does not reload problem types while misshipment draft reconcile is in flight", async () => {
      const markSectionAsLoaded = vi.fn();
      let resolveApply;
      const applyPromise = new Promise((resolve) => {
        resolveApply = resolve;
      });
      const mockApplyMisshipmentSelection = vi.fn().mockReturnValue(applyPromise);
      mockUseRmaCaseTypeForm.mockReturnValue({
        fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
        handlers: { handleOutOfBoxFailureChange: vi.fn(), handleSelectedCaseTypeChange: vi.fn() },
        resolveCaseType: mockResolveCaseType,
        applyMisshipmentSelection: mockApplyMisshipmentSelection,
        isResolving: false,
      });

      const machineState = buildMachineState({
        rmaProductInformation: {
          availableCaseTypes: [{ caseType: CASE_TYPES.RMA_MISSHIPMENT }],
        },
      });

      const { rerender } = render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={machineState}
          isDraft
          draftData={{
            selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockApplyMisshipmentSelection).toHaveBeenCalledTimes(1);
      });

      rerender(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [{ caseType: CASE_TYPES.RMA_MISSHIPMENT }],
              resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            },
          })}
          isDraft
          draftData={{
            selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(mockApplyMisshipmentSelection).toHaveBeenCalledTimes(1);

      resolveApply();
      await vi.waitFor(() => {
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
    });

    it("applies the Product Details misshipment alias as the selected case type on draft reopen", async () => {
      const markSectionAsLoaded = vi.fn();
      const mockApplyMisshipmentSelection = vi.fn();
      mockUseRmaCaseTypeForm.mockReturnValue({
        fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
        handlers: { handleOutOfBoxFailureChange: vi.fn(), handleSelectedCaseTypeChange: vi.fn() },
        resolveCaseType: mockResolveCaseType,
        applyMisshipmentSelection: mockApplyMisshipmentSelection,
        invalidatePendingResolutions: vi.fn(),
        isResolving: false,
      });

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [{ caseType: CASE_TYPES.RMA_MISSHIPMENT }],
            },
          })}
          isDraft
          draftData={{
            selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockApplyMisshipmentSelection).toHaveBeenCalledWith(CASE_TYPES.RMA_MISSHIPMENT, {
          preserveProblem: true,
          silent: true,
        });
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
    });

    it("falls back from Upgrade to Repair when Product Details lists Upgrade but eligibility is false", async () => {
      const markSectionAsLoaded = vi.fn();
      const mockApplyUpgradeSelection = vi.fn();
      mockUseRmaCaseTypeForm.mockReturnValue({
        fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
        handlers: { handleOutOfBoxFailureChange: vi.fn(), handleSelectedCaseTypeChange: vi.fn() },
        resolveCaseType: mockResolveCaseType,
        applyMisshipmentSelection: vi.fn(),
        applyUpgradeSelection: mockApplyUpgradeSelection,
        invalidatePendingResolutions: vi.fn(),
        isResolving: false,
      });

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [
                { caseType: CASE_TYPES.RMA_REPAIR },
                { caseType: CASE_TYPES.RMA_UPGRADE },
              ],
              hasActiveTechAssurance: false,
              techAssuranceEligible: false,
            },
          })}
          isDraft
          draftData={{
            selectedCaseType: CASE_TYPES.RMA_UPGRADE,
            resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
            outOfBoxFailure: true,
          }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
      expect(mockApplyUpgradeSelection).not.toHaveBeenCalled();
      expect(send).toHaveBeenCalledWith({
        type: "UPDATE",
        section: "rmaCaseType",
        data: expect.objectContaining({
          selectedCaseType: CASE_TYPES.RMA_REPAIR,
          outOfBoxFailure: null,
        }),
      });
    });

    it("applies Upgrade on draft reopen when Product Details offers it and eligibility is true", async () => {
      const markSectionAsLoaded = vi.fn();
      const mockApplyUpgradeSelection = vi.fn();
      mockUseRmaCaseTypeForm.mockReturnValue({
        fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
        handlers: { handleOutOfBoxFailureChange: vi.fn(), handleSelectedCaseTypeChange: vi.fn() },
        resolveCaseType: mockResolveCaseType,
        applyMisshipmentSelection: vi.fn(),
        applyUpgradeSelection: mockApplyUpgradeSelection,
        invalidatePendingResolutions: vi.fn(),
        isResolving: false,
      });

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [
                { caseType: CASE_TYPES.RMA_REPAIR },
                { caseType: CASE_TYPES.RMA_UPGRADE },
              ],
              techAssuranceEligible: true,
            },
          })}
          isDraft
          draftData={{
            selectedCaseType: CASE_TYPES.RMA_UPGRADE,
            resolvedCaseType: CASE_TYPES.RMA_UPGRADE,
            outOfBoxFailure: false,
          }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockApplyUpgradeSelection).toHaveBeenCalledWith({
          preserveProblem: true,
          outOfBoxFailure: false,
        });
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
    });

    it("applies Sales Return selection when reopening a sales-return draft", async () => {
      const markSectionAsLoaded = vi.fn();
      const mockApplySalesReturnSelection = vi.fn();
      mockUseRmaCaseTypeForm.mockReturnValue({
        fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
        handlers: { handleOutOfBoxFailureChange: vi.fn(), handleSelectedCaseTypeChange: vi.fn() },
        resolveCaseType: mockResolveCaseType,
        applyMisshipmentSelection: vi.fn(),
        applyUpgradeSelection: vi.fn(),
        applySalesReturnSelection: mockApplySalesReturnSelection,
        invalidatePendingResolutions: vi.fn(),
        isResolving: false,
      });

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [
                { caseType: CASE_TYPES.RMA_REPAIR },
                { caseType: CASE_TYPES.RMA_SALES_RETURN },
              ],
            },
          })}
          isDraft
          draftData={{
            selectedCaseType: CASE_TYPES.RMA_SALES_RETURN,
            resolvedCaseType: CASE_TYPES.RMA_SALES_RETURN,
          }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockApplySalesReturnSelection).toHaveBeenCalledWith(CASE_TYPES.RMA_SALES_RETURN, {
          preserveProblem: true,
        });
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
      expect(mockResolveCaseType).not.toHaveBeenCalled();
    });

    it("skips DOA resolution when Product Details is already Replacement", async () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [{ caseType: CASE_TYPES.RMA_REPLACEMENT }],
              resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
              resolvedRequestReasons: ["Part Failure"],
            },
          })}
          isDraft
          draftData={{ outOfBoxFailure: true, resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      await vi.waitFor(() => {
        expect(mockResolveCaseType).not.toHaveBeenCalled();
        expect(send).toHaveBeenCalledWith({
          type: "UPDATE",
          section: "rmaProductInformation",
          data: {
            resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
            resolvedRequestReasons: ["Part Failure"],
            doaReconciled: true,
          },
        });
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
    });

    it("invokes onDoaReplacementExpired when a DOA-converted draft re-resolves to Repair", async () => {
      const onDoaReplacementExpired = vi.fn();
      mockResolveCaseType.mockResolvedValue({
        resolvedCaseType: CASE_TYPES.RMA_REPAIR,
        resolvedRequestReasons: ["Part Failure"],
        doaReconciled: true,
      });
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [{ caseType: CASE_TYPES.RMA_REPAIR }],
              resolvedCaseType: CASE_TYPES.RMA_REPAIR,
            },
          })}
          isDraft
          draftData={{ outOfBoxFailure: true, resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
          onDoaReplacementExpired={onDoaReplacementExpired}
        />
      );

      await vi.waitFor(() => {
        expect(onDoaReplacementExpired).toHaveBeenCalledWith({
          resolvedCaseType: CASE_TYPES.RMA_REPAIR,
          resolvedRequestReasons: ["Part Failure"],
          doaReconciled: true,
        });
        expect(mockAddToast).not.toHaveBeenCalled();
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
    });

    it("skips resolution and marks the section loaded when OOB was never answered", () => {
      const markSectionAsLoaded = vi.fn();

      render(
        <RmaCaseType
          send={send}
          isDisabled={false}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [{ caseType: CASE_TYPES.RMA_REPAIR }],
            },
          })}
          isDraft
          draftData={{ outOfBoxFailure: null }}
          draftLoadingStatus={{ rmaProductInformation: true }}
          markSectionAsLoaded={markSectionAsLoaded}
        />
      );

      expect(mockResolveCaseType).not.toHaveBeenCalled();
      expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
    });

    it("waits for availableCaseTypes before latching Repair reconcile", async () => {
      const markSectionAsLoaded = vi.fn();
      const draftProps = {
        send,
        isDisabled: false,
        isDraft: true,
        draftData: { outOfBoxFailure: true, resolvedCaseType: CASE_TYPES.RMA_REPAIR },
        draftLoadingStatus: { rmaProductInformation: true },
        markSectionAsLoaded,
      };

      const { rerender } = render(
        <RmaCaseType
          {...draftProps}
          machineState={buildMachineState({
            rmaProductInformation: { resolvedCaseType: CASE_TYPES.RMA_REPAIR },
          })}
        />
      );

      expect(mockResolveCaseType).not.toHaveBeenCalled();
      expect(markSectionAsLoaded).not.toHaveBeenCalled();

      rerender(
        <RmaCaseType
          {...draftProps}
          machineState={buildMachineState({
            rmaProductInformation: {
              availableCaseTypes: [
                { caseType: CASE_TYPES.RMA_REPLACEMENT, requestReasons: ["Part Failure"] },
              ],
              resolvedRequestReasons: ["Part Failure"],
              isSerialized: true,
            },
          })}
        />
      );

      await vi.waitFor(() => {
        expect(mockResolveCaseType).not.toHaveBeenCalled();
        expect(send).toHaveBeenCalledWith({
          type: "UPDATE",
          section: "rmaProductInformation",
          data: {
            resolvedCaseType: CASE_TYPES.RMA_REPLACEMENT,
            resolvedRequestReasons: ["Part Failure"],
            doaReconciled: true,
          },
        });
        expect(markSectionAsLoaded).toHaveBeenCalledWith("rmaCaseType");
      });
    });
  });

  it("writes empty case type to the machine when the section becomes disabled after being enabled", () => {
    const mockInvalidatePendingResolutions = vi.fn();
    mockUseRmaCaseTypeForm.mockReturnValue({
      fields: rmaCaseTypeGridFields.map((f) => ({ ...f, showWhen: true })),
      handlers: { handleOutOfBoxFailureChange: vi.fn(), handleSelectedCaseTypeChange: vi.fn() },
      resolveCaseType: mockResolveCaseType,
      applyMisshipmentSelection: vi.fn(),
      applyUpgradeSelection: vi.fn(),
      applySalesReturnSelection: vi.fn(),
      invalidatePendingResolutions: mockInvalidatePendingResolutions,
      isResolving: false,
    });

    const { rerender } = render(
      <RmaCaseType
        send={send}
        isDisabled={false}
        machineState={buildMachineState({
          rmaCaseType: {
            selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
          },
        })}
      />
    );

    send.mockClear();

    rerender(
      <RmaCaseType
        send={send}
        isDisabled={true}
        machineState={buildMachineState(
          {
            rmaCaseType: {
              selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
              resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            },
          },
          { rmaCaseType: { isDisabled: true } }
        )}
      />
    );

    expect(mockInvalidatePendingResolutions).toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith({
      type: "UPDATE",
      section: "rmaCaseType",
      data: expect.objectContaining({
        selectedCaseType: "",
        resolvedCaseType: "",
      }),
    });
    expect(send).toHaveBeenCalledWith({
      type: "UPDATE",
      section: "rmaProductInformation",
      data: { resolvedCaseType: "", resolvedRequestReasons: [], doaReconciled: false },
    });
  });

  it("does not wipe case type when mounted already disabled", () => {
    render(
      <RmaCaseType
        send={send}
        isDisabled={true}
        machineState={buildMachineState(
          {
            rmaCaseType: {
              selectedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
              resolvedCaseType: CASE_TYPES.RMA_MISSHIPMENT,
            },
          },
          { rmaCaseType: { isDisabled: true } }
        )}
      />
    );

    expect(screen.getByTestId("rendered-field-selectedCaseType")).toHaveAttribute(
      "data-value",
      CASE_TYPES.RMA_MISSHIPMENT
    );
    expect(send).not.toHaveBeenCalledWith(
      expect.objectContaining({
        section: "rmaProductInformation",
        data: { resolvedCaseType: "", doaReconciled: false },
      })
    );
  });
});
