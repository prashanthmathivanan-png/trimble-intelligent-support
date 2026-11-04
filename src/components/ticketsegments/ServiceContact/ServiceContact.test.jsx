import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import ServiceContact from "./ServiceContact";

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

vi.mock("../shared/contactLookup/contactLookupHandlers", () => ({
  fetchExternalUserDefaults: (...args) => mockState.fetchExternalUserDefaults(...args),
  createDistributionPartnerInputHandler: () => vi.fn(),
  createContactInputHandler: () => vi.fn(),
  createOpenDistributionPartnerModal: () => vi.fn(),
  createDistributionPartnerSelectHandler: () => vi.fn(),
  createOpenContactModal: () => vi.fn(),
  createContactSelectHandler: () => vi.fn(),
  getContactFieldUpdates: (...args) => mockState.getContactFieldUpdates(...args),
}));

vi.mock("../shared/contactLookup/contactLookupFields", () => ({
  contactLookupFields: () => [{ id: "distributionPartner", section: "contact" }],
}));

vi.mock("../shared/contactLookup/contactLookupConditions", () => ({
  contactLookupConditions: [],
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: ({ name }) => <div data-testid="section-header">{name}</div>,
}));

describe("ServiceContact", () => {
  const send = vi.fn();
  const markSectionAsLoaded = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockState.isExternalUser = false;
    mockState.accountId = "";
    mockState.getContactFieldUpdates.mockReturnValue({});
  });

  it("hydrates contact draft even when done is true", async () => {
    render(
      <ServiceContact
        send={send}
        isDisabled={false}
        machineState={{ context: { formData: {}, sectionStatus: { serviceContact: {} } } }}
        isDraft={true}
        draftData={{
          distributionPartner: "DP One",
          distributionPartnerAccountId: "A1",
          contact: "Jane Doe",
          contactInfo: "jane@example.com",
        }}
        draftLoadingStatus={{ done: true, serviceProblem: true, serviceContact: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(markSectionAsLoaded).toHaveBeenCalledWith("serviceContact");
      expect(markSectionAsLoaded).toHaveBeenCalledWith("done");
    });
  });

  it("auto-populates defaults for active external users", async () => {
    mockState.isExternalUser = true;
    mockState.accountId = "ACC-123";

    render(
      <ServiceContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {},
            sectionStatus: { serviceProblem: { isValid: true }, serviceContact: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false, serviceContact: false }}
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

  it("does not auto-populate defaults before prerequisite section is valid", async () => {
    mockState.isExternalUser = true;
    mockState.accountId = "ACC-123";

    render(
      <ServiceContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {},
            sectionStatus: { serviceProblem: { isValid: false }, serviceContact: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false, serviceContact: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockState.fetchExternalUserDefaults).not.toHaveBeenCalled();
    });
  });

  it("auto-populates defaults in draft flow when admin prerequisite section is active", async () => {
    mockState.isExternalUser = true;
    mockState.accountId = "ACC-123";

    render(
      <ServiceContact
        send={send}
        isDisabled={true}
        machineState={{
          context: {
            formData: {},
            sectionStatus: {
              serviceProblem: { isValid: false, isActive: true },
              serviceContact: { isDisabled: true },
            },
          },
        }}
        isDraft={true}
        draftData={{}}
        draftLoadingStatus={{ done: true, serviceProblem: true, serviceContact: true }}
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

  it("auto-populates defaults in draft flow when repair prerequisite section is active", async () => {
    mockState.isExternalUser = true;
    mockState.accountId = "ACC-456";

    render(
      <ServiceContact
        send={send}
        isDisabled={true}
        machineState={{
          context: {
            formData: { repairProblem: {} },
            sectionStatus: {
              repairProblem: { isValid: false, isActive: true },
              serviceContact: { isDisabled: true },
            },
          },
        }}
        isDraft={true}
        draftData={{}}
        draftLoadingStatus={{ done: true, repairProblem: true, serviceContact: true }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockState.fetchExternalUserDefaults).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: "ACC-456",
          setFormValues: expect.any(Function),
        })
      );
    });
  });

  it("does not auto-populate in draft flow when draft contact values already exist", async () => {
    mockState.isExternalUser = true;
    mockState.accountId = "ACC-123";

    render(
      <ServiceContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {
              serviceContact: {
                distributionPartner: "Draft Partner",
                distributionPartnerAccountId: "DP-1",
                distributionPartnerInfo: "Draft Address",
                contact: "Draft Contact",
                contactInfo: "draft@example.com",
              },
            },
            sectionStatus: {
              serviceProblem: { isValid: true, isActive: false },
              serviceContact: { isDisabled: false },
            },
          },
        }}
        isDraft={true}
        draftData={{}}
        draftLoadingStatus={{ done: true, serviceProblem: true, serviceContact: true }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(mockState.fetchExternalUserDefaults).not.toHaveBeenCalled();
    });
  });

  it("disables contact fields while prerequisite section is invalid", async () => {
    render(
      <ServiceContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {},
            sectionStatus: { serviceProblem: { isValid: false }, serviceContact: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false, serviceContact: false }}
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

  it("preserves existing contact values when prerequisite section is invalid", async () => {
    render(
      <ServiceContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {
              serviceContact: {
                distributionPartner: "Dealer A",
                distributionPartnerAccountId: "ACC-1",
                distributionPartnerInfo: "Address",
                contact: "John Doe",
                contactInfo: "john@example.com",
              },
            },
            sectionStatus: { serviceProblem: { isValid: false }, serviceContact: {} },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: false, serviceProblem: false, serviceContact: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "UPDATE",
          section: "serviceContact",
          data: expect.objectContaining({
            distributionPartner: "Dealer A",
            distributionPartnerAccountId: "ACC-1",
            distributionPartnerInfo: "Address",
            contact: "John Doe",
            contactInfo: "john@example.com",
          }),
        })
      );
    });
  });

  it("preserves draft contact values while prerequisite is invalid", async () => {
    render(
      <ServiceContact
        send={send}
        isDisabled={false}
        machineState={{
          context: {
            formData: {
              serviceContact: {},
            },
            sectionStatus: {
              serviceProblem: { isValid: false },
              serviceContact: { isDisabled: true },
            },
          },
        }}
        isDraft={true}
        draftData={{
          distributionPartner: "Draft Dealer",
          distributionPartnerAccountId: "ACC-DRAFT",
          distributionPartnerInfo: "Draft Address",
          contact: "Draft User",
          contactInfo: "draft@example.com",
        }}
        draftLoadingStatus={{ done: true, serviceProblem: true, serviceContact: false }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "UPDATE",
          section: "serviceContact",
          data: expect.objectContaining({
            distributionPartner: "Draft Dealer",
            distributionPartnerAccountId: "ACC-DRAFT",
            distributionPartnerInfo: "Draft Address",
            contact: "Draft User",
            contactInfo: "draft@example.com",
          }),
        })
      );
    });
  });

  it("does not clear contact values for case-view data when section is disabled", async () => {
    render(
      <ServiceContact
        send={send}
        isDisabled={true}
        machineState={{
          context: {
            formData: {
              isCaseData: true,
              serviceContact: {
                distributionPartner: "Salesforce internal Test Account",
                distributionPartnerAccountId: "1712591472063666",
                distributionPartnerInfo: "3433 Tree Court Industrial\nSt Louis",
                contact: "aadharsh_ramanathan@trimble.com",
                contactInfo: "aadharsh_ramanathan@trimble.com",
              },
            },
            sectionStatus: {
              serviceProblem: { isValid: false },
              serviceContact: { isDisabled: true },
            },
          },
        }}
        isDraft={false}
        draftData={null}
        draftLoadingStatus={{ done: true, serviceProblem: true, serviceContact: true }}
        markSectionAsLoaded={markSectionAsLoaded}
        shouldHighlight={false}
      />
    );

    await waitFor(() => {
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "UPDATE",
          section: "serviceContact",
          data: expect.objectContaining({
            distributionPartner: "Salesforce internal Test Account",
            distributionPartnerAccountId: "1712591472063666",
            contact: "aadharsh_ramanathan@trimble.com",
          }),
        })
      );
    });
  });

  it("re-emits SERVICE_CONTACT_VALID when section re-enables with preserved values", async () => {
    const initialProps = {
      send,
      isDisabled: false,
      machineState: {
        context: {
          formData: {
            serviceContact: {
              distributionPartner: "Dealer A",
              distributionPartnerAccountId: "ACC-1",
              distributionPartnerInfo: "Address",
              contact: "John Doe",
              contactInfo: "john@example.com",
            },
          },
          sectionStatus: {
            serviceProblem: { isValid: false, isActive: true },
            serviceContact: { isDisabled: true, isValid: false },
          },
        },
      },
      isDraft: false,
      draftData: null,
      draftLoadingStatus: { done: false, serviceProblem: false, serviceContact: false },
      markSectionAsLoaded,
      shouldHighlight: false,
    };

    const { rerender } = render(<ServiceContact {...initialProps} />);

    rerender(
      <ServiceContact
        {...initialProps}
        machineState={{
          context: {
            formData: {
              serviceContact: {
                distributionPartner: "Dealer A",
                distributionPartnerAccountId: "ACC-1",
                distributionPartnerInfo: "Address",
                contact: "John Doe",
                contactInfo: "john@example.com",
              },
            },
            sectionStatus: {
              serviceProblem: { isValid: true, isActive: true },
              serviceContact: { isDisabled: false, isValid: false },
            },
          },
        }}
      />
    );

    await waitFor(() => {
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "SERVICE_CONTACT_VALID",
          section: "serviceContact",
          data: expect.objectContaining({
            distributionPartnerAccountId: "ACC-1",
            contactInfo: "john@example.com",
          }),
        })
      );
    });
  });

  it("re-emits SERVICE_CONTACT_INVALID when section re-enables with incomplete preserved values", async () => {
    const initialProps = {
      send,
      isDisabled: false,
      machineState: {
        context: {
          formData: {
            serviceContact: {
              distributionPartner: "Dealer A",
              distributionPartnerAccountId: "",
              distributionPartnerInfo: "Address",
              contact: "John Doe",
              contactInfo: "",
            },
          },
          sectionStatus: {
            serviceProblem: { isValid: false, isActive: true },
            serviceContact: { isDisabled: true, isValid: false },
          },
        },
      },
      isDraft: false,
      draftData: null,
      draftLoadingStatus: { done: false, serviceProblem: false, serviceContact: false },
      markSectionAsLoaded,
      shouldHighlight: false,
    };

    const { rerender } = render(<ServiceContact {...initialProps} />);

    rerender(
      <ServiceContact
        {...initialProps}
        machineState={{
          context: {
            formData: {
              serviceContact: {
                distributionPartner: "Dealer A",
                distributionPartnerAccountId: "",
                distributionPartnerInfo: "Address",
                contact: "John Doe",
                contactInfo: "",
              },
            },
            sectionStatus: {
              serviceProblem: { isValid: true, isActive: true },
              serviceContact: { isDisabled: false, isValid: false },
            },
          },
        }}
      />
    );

    await waitFor(() => {
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "SERVICE_CONTACT_INVALID",
          section: "serviceContact",
        })
      );
    });
  });
});
