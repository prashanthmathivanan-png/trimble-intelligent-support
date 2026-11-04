import { render, screen, waitFor } from "@testing-library/react";
import BasicInformation from "./BasicInformation";
import { useSupportCatalog } from "./hooks/useSupportCatalog";

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],
    getGridRowClassName: () => "",
    getFieldClassName: () => "",
    columnLayoutStyle: {},
  }),
  renderField: ({ field }) => <div data-testid={`field-${field.id}`}>{field.label}</div>,
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  applyMatrixBehaviors: (fields) => fields,
  filterVisibleFields: (fields) => fields,
}));

vi.mock("./utils/BasicInformationUtils", () => ({
  useBasicInformationForm: (_componentState, _setters, fieldsWithBehaviors) => ({
    handlers: {
      handleDraftBusinessSectorChange: vi.fn((_businessSector, _coreApplication, markSection) => {
        markSection("basicInformation");
      }),
    },
    fields: fieldsWithBehaviors,
  }),
}));

vi.mock("./hooks/useSupportCatalog", () => ({
  useSupportCatalog: vi.fn(() => ({ items: [], isLoading: false, error: null })),
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: vi.fn(),
    setFieldInvalid: vi.fn(),
    setFieldMessage: vi.fn(),
    requiredFieldIds: ["businessSector", "coreApplication"],
  }),
}));

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ name }) => <div data-testid="section-header">{name}</div>,
}));

describe("BasicInformation", () => {
  const machineState = {
    context: {
      formData: {
        basicInformation: {},
      },
    },
  };

  const baseProps = {
    send: vi.fn(),
    isDisabled: false,
    machineState,
    isDraft: false,
    draftData: null,
    draftLoadingStatus: {},
    markSectionAsLoaded: vi.fn(),
    shouldHighlight: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders section header and grid fields", () => {
    render(<BasicInformation {...baseProps} />);

    expect(screen.getByTestId("section-header")).toHaveTextContent("Basic Information");
    expect(screen.getByTestId("field-businessSector")).toBeInTheDocument();
    expect(screen.getByTestId("field-coreApplication")).toBeInTheDocument();
  });

  it("sends UPDATE events for the basicInformation section", async () => {
    render(<BasicInformation {...baseProps} />);

    await waitFor(() => {
      expect(baseProps.send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "UPDATE",
          section: "basicInformation",
        })
      );
    });
  });

  it("loads draft values and marks section as loaded", async () => {
    const markSectionAsLoaded = vi.fn();
    render(
      <BasicInformation
        {...baseProps}
        isDraft={true}
        draftData={{ businessSector: "Geospatial", coreApplication: "Survey" }}
        draftLoadingStatus={{ done: false, basicInformation: false }}
        markSectionAsLoaded={markSectionAsLoaded}
      />
    );

    await waitFor(() => {
      expect(markSectionAsLoaded).toHaveBeenCalledWith("basicInformation");
    });
  });

  it("skips the support catalog when viewing case data", () => {
    render(
      <BasicInformation
        {...baseProps}
        machineState={{
          context: {
            formData: {
              isCaseData: true,
              basicInformation: {
                businessSector: "Trimble Advanced Positioning",
                coreApplication: "Real time networks",
              },
            },
          },
        }}
      />
    );

    expect(useSupportCatalog).toHaveBeenCalledWith({ enabled: false });
  });

  it("loads the support catalog when creating a ticket", () => {
    render(<BasicInformation {...baseProps} />);

    expect(useSupportCatalog).toHaveBeenCalledWith({ enabled: true });
  });
});
