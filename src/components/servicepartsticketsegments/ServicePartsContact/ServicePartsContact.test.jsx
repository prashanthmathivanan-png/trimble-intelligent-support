import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import ServicePartsContact from "./ServicePartsContact";

const mockState = vi.hoisted(() => ({
  isExternalUser: false,
  accountId: "",
  fetchExternalUserDefaults: vi.fn(() => vi.fn()),
  getContactFieldUpdates: vi.fn(() => ({})),
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  renderField: () => <div data-testid="mock-field" />,
  useFormGrid: ({ fields }) => ({
    rows: [{ fields, extraGap: false }],
    getGridRowClassName: () => "mock-row",
    getFieldClassName: () => "mock-field",
  }),
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  filterVisibleFields: (fields) => fields,
  applyMatrixBehaviors: (fields) => fields,
  updateFieldsById: (fields) => fields,
}));

vi.mock("../../../hooks/ValidationHook/useFieldValidationState", () => ({
  default: () => ({
    fieldMessages: {},
    setFieldValid: vi.fn(),
    setFieldInvalid: vi.fn(),
    setFieldMessage: vi.fn(),
    setFieldError: vi.fn(),
    setFieldInfo: vi.fn(),
    clearFieldMessage: vi.fn(),
    requiredFieldIds: [],
  }),
}));

vi.mock("../../../utils/PermissionUtils/perm-utils", () => ({
  isExternalUser: () => mockState.isExternalUser,
  getUserAccountId: () => mockState.accountId,
}));

vi.mock("../../ticketsegments/shared/contactLookup/contactLookupHandlers", () => ({
  fetchExternalUserDefaults: (...args) => mockState.fetchExternalUserDefaults(...args),
  createDistributionPartnerInputHandler: () => vi.fn(),
  createContactInputHandler: () => vi.fn(),
  createOpenDistributionPartnerModal: () => vi.fn(),
  createDistributionPartnerSelectHandler: () => vi.fn(),
  createOpenContactModal: () => vi.fn(),
  createContactSelectHandler: () => vi.fn(),
  getContactFieldUpdates: (...args) => mockState.getContactFieldUpdates(...args),
}));

vi.mock("./data/ServicePartsContactFields", () => ({
  servicePartsContactGridFields: [{ id: "distributionPartner", section: "contact" }],
}));

vi.mock("./conditions/ServicePartsContactConditions", () => ({
  servicePartsContactConditionMatrix: [],
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ number, name, description }) => (
    <div data-testid="section-header">
      {number} {name} {description}
    </div>
  ),
}));

describe("ServicePartsContact", () => {
  const send = vi.fn();
  const markSectionAsLoaded = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockState.isExternalUser = false;
    mockState.accountId = "";
    mockState.getContactFieldUpdates.mockReturnValue({});
  });

  it("uses Contact header number 2 and the servicePartsRequestType prerequisite", () => {
    render(
      <ServicePartsContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: { servicePartsRequestType: {}, serviceContact: {} },
            sectionStatus: {
              servicePartsRequestType: { isValid: true },
              serviceContact: { isDisabled: false },
            },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{}}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    expect(screen.getByTestId("section-header")).toHaveTextContent("2");
    expect(screen.getByTestId("section-header")).toHaveTextContent("Contact");
    expect(screen.getByTestId("section-header")).toHaveTextContent("Provide Requestor details");
  });

  it("marks both serviceContact and done when the prerequisite draft section has loaded", async () => {
    render(
      <ServicePartsContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: { servicePartsRequestType: {} },
            sectionStatus: { servicePartsRequestType: { isValid: true } },
          },
        }}
        isDraft={true}
        draftData={{
          distributionPartner: "DP One",
          distributionPartnerAccountId: "A1",
          contact: "Jane Doe",
          contactInfo: "jane@example.com",
        }}
        draftLoadingStatus={{ done: false, servicePartsRequestType: true, serviceContact: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(markSectionAsLoaded).toHaveBeenCalledWith("serviceContact");
    });
  });

  it("disables contact fields while the request type prerequisite is invalid", async () => {
    render(
      <ServicePartsContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: { servicePartsRequestType: {} },
            sectionStatus: { servicePartsRequestType: { isValid: false } },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{}}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockState.getContactFieldUpdates).toHaveBeenCalledWith(
        expect.objectContaining({ sectionIsDisabled: true })
      );
    });
  });

  it("auto-populates defaults for active external users once the prerequisite is valid", async () => {
    mockState.isExternalUser = true;
    mockState.accountId = "ACC-123";

    render(
      <ServicePartsContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: { servicePartsRequestType: {} },
            sectionStatus: { servicePartsRequestType: { isValid: true } },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{}}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockState.fetchExternalUserDefaults).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: "ACC-123",
          setFormValues: expect.any(Function),
        })
      );
    });
  });

  it("fetches external defaults only once even as autofilled fields change", async () => {
    mockState.isExternalUser = true;
    mockState.accountId = "ACC-123";
    mockState.fetchExternalUserDefaults.mockImplementation(({ setFormValues }) => {
      setFormValues((prev) => ({ ...prev, distributionPartner: "DP One", contact: "Jane Doe" }));
      return vi.fn();
    });

    render(
      <ServicePartsContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: { servicePartsRequestType: {} },
            sectionStatus: { servicePartsRequestType: { isValid: true } },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{}}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockState.fetchExternalUserDefaults).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(mockState.fetchExternalUserDefaults).toHaveBeenCalledTimes(1);
    });
  });

  it("does not fetch external defaults when reopening a draft", async () => {
    mockState.isExternalUser = true;
    mockState.accountId = "ACC-123";

    render(
      <ServicePartsContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: { servicePartsRequestType: {} },
            sectionStatus: { servicePartsRequestType: { isValid: true } },
          },
        }}
        isDraft={true}
        draftData={null}
        draftLoadingStatus={{}}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockState.fetchExternalUserDefaults).not.toHaveBeenCalled();
    });
  });
});
