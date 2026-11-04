import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import Contact from "./Contact";

vi.mock("../../../services/AccountManagementServices/technicianManagementService", () => ({
  default: {
    getDistributorPartners: vi.fn(),
    getContacts: vi.fn(),
  },
}));

vi.mock("../../../utils/PermissionUtils/perm-utils", () => ({
  isExternalUser: vi.fn(),
  isInternalUser: vi.fn(),
  getUserAccountId: vi.fn(),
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

vi.mock("../../../hooks/ClearHiddenFieldValues/useClearHiddenFieldValues", () => ({
  useClearHiddenFieldValues: vi.fn(),
}));

vi.mock("../../../utils/FormUtils/form-utils", () => ({
  useFormGrid: () => ({
    rows: [],
    getGridRowClassName: vi.fn(() => ""),
    getFieldClassName: vi.fn(() => ""),
  }),
  renderField: () => null,
}));

vi.mock("../../../utils/FieldUtils/fieldUtils", () => ({
  filterVisibleFields: () => [],
  applyMatrixBehaviors: (fields) => fields,
  updateFieldsById: (fields) => fields,
}));

vi.mock("../../common/FormSectionHeader/FormSectionHeader", () => ({
  default: () => <div data-testid="form-section-header" />,
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children }) => <div>{children}</div>,
}));

import TechnicianManagementService from "../../../services/AccountManagementServices/technicianManagementService";
import {
  isExternalUser,
  isInternalUser,
  getUserAccountId,
} from "../../../utils/PermissionUtils/perm-utils";

describe("Contact", () => {
  const mockSend = vi.fn();

  const defaultMachineState = {
    value: "contact",
    context: {
      formData: {
        basicInformation: {},
        problem: {},
        contact: {},
      },
      sectionStatus: {
        contact: { isValid: false, isDisabled: false },
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    isInternalUser.mockReturnValue(false);
    isExternalUser.mockReturnValue(false);
    getUserAccountId.mockReturnValue(null);
    TechnicianManagementService.getDistributorPartners.mockResolvedValue({ data: [] });
    TechnicianManagementService.getContacts.mockResolvedValue({ data: [] });
  });

  const renderContact = (props = {}) => {
    const defaultProps = {
      send: mockSend,
      isDisabled: false,
      machineState: defaultMachineState,
      isDraft: false,
      draftData: null,
      draftLoadingStatus: {},
      markSectionAsLoaded: vi.fn(),
      shouldHighlight: false,
    };
    return render(<Contact {...defaultProps} {...props} />);
  };

  describe("External User Auto-populate Contact", () => {
    const mockPartnerResponse = {
      data: [
        {
          name: "Acme Distributor",
          fchPartyId: "PARTNER-123",
          billingAddress: {
            street: "123 Main St",
            city: "Springfield",
            state: "IL",
            postalCode: "62701",
            country: "US",
          },
        },
      ],
    };

    const mockContactResponse = {
      data: [
        {
          id: "CONTACT-1",
          firstName: "Jane",
          lastName: "Doe",
          email: "jane.doe@acme.com",
          phone: "+1-555-0123",
          accountId: "PARTNER-123",
        },
      ],
    };

    beforeEach(() => {
      isExternalUser.mockReturnValue(true);
      getUserAccountId.mockReturnValue("ACC-EXT-001");
      TechnicianManagementService.getDistributorPartners.mockResolvedValue(mockPartnerResponse);
      TechnicianManagementService.getContacts.mockResolvedValue(mockContactResponse);
    });

    it("should call getContacts with empty filter after distribution partner is fetched", async () => {
      renderContact();

      await waitFor(() => {
        expect(TechnicianManagementService.getContacts).toHaveBeenCalledWith({
          accountId: "PARTNER-123",
          page: 1,
          limit: 1,
        });
      });
    });

    it("should call getDistributorPartners for external user on mount", async () => {
      renderContact();

      await waitFor(() => {
        expect(TechnicianManagementService.getDistributorPartners).toHaveBeenCalledWith({
          accountNumber: "ACC-EXT-001",
        });
      });
    });

    it("should populate contact name and info via send UPDATE after auto-populate", async () => {
      renderContact();

      await waitFor(() => {
        expect(mockSend).toHaveBeenCalledWith(
          expect.objectContaining({
            type: "UPDATE",
            section: "contact",
            data: expect.objectContaining({
              contact: "Jane Doe",
              contactInfo: "jane.doe@acme.com\n+1-555-0123",
            }),
          })
        );
      });
    });

    it("should populate distribution partner fields via send UPDATE", async () => {
      renderContact();

      await waitFor(() => {
        expect(mockSend).toHaveBeenCalledWith(
          expect.objectContaining({
            type: "UPDATE",
            section: "contact",
            data: expect.objectContaining({
              distributionPartner: "Acme Distributor",
              distributionPartnerAccountId: "PARTNER-123",
              distributionPartnerInfo: "123 Main St\nSpringfield\nIL\n62701\nUS",
            }),
          })
        );
      });
    });

    it("should not call getContacts if distribution partner API returns empty", async () => {
      TechnicianManagementService.getDistributorPartners.mockResolvedValue({ data: [] });

      renderContact();

      await waitFor(() => {
        expect(TechnicianManagementService.getDistributorPartners).toHaveBeenCalled();
      });

      expect(TechnicianManagementService.getContacts).not.toHaveBeenCalled();
    });

    it("should not call getContacts if partner has no fchPartyId", async () => {
      TechnicianManagementService.getDistributorPartners.mockResolvedValue({
        data: [{ name: "No ID Partner", fchPartyId: "", billingAddress: {} }],
      });

      renderContact();

      await waitFor(() => {
        expect(TechnicianManagementService.getDistributorPartners).toHaveBeenCalled();
      });

      expect(TechnicianManagementService.getContacts).not.toHaveBeenCalled();
    });

    it("should not call APIs if component is disabled", async () => {
      renderContact({ isDisabled: true });

      await waitFor(() => {
        expect(TechnicianManagementService.getDistributorPartners).not.toHaveBeenCalled();
      });

      expect(TechnicianManagementService.getContacts).not.toHaveBeenCalled();
    });

    it("should not fetch distribution partner or contact for internal users", async () => {
      isExternalUser.mockReturnValue(false);
      isInternalUser.mockReturnValue(true);
      getUserAccountId.mockReturnValue("ACC-INT-001");

      renderContact();

      await waitFor(() => {
        expect(TechnicianManagementService.getDistributorPartners).not.toHaveBeenCalled();
      });

      expect(TechnicianManagementService.getContacts).not.toHaveBeenCalled();
    });

    it("should not fetch if getUserAccountId returns null", async () => {
      getUserAccountId.mockReturnValue(null);

      renderContact();

      await waitFor(() => {
        expect(TechnicianManagementService.getDistributorPartners).not.toHaveBeenCalled();
      });

      expect(TechnicianManagementService.getContacts).not.toHaveBeenCalled();
    });

    it("should handle getContacts API returning empty data gracefully", async () => {
      TechnicianManagementService.getContacts.mockResolvedValue({ data: [] });

      renderContact();

      await waitFor(() => {
        expect(TechnicianManagementService.getContacts).toHaveBeenCalled();
      });

      const updateCalls = mockSend.mock.calls.filter(
        (call) => call[0]?.type === "UPDATE" && call[0]?.section === "contact"
      );
      const lastUpdate = updateCalls[updateCalls.length - 1]?.[0]?.data;
      expect(lastUpdate?.contact).toBe("");
    });

    it("should handle getContacts API error gracefully", async () => {
      TechnicianManagementService.getContacts.mockRejectedValue(new Error("Network error"));

      renderContact();

      await waitFor(() => {
        expect(TechnicianManagementService.getContacts).toHaveBeenCalled();
      });
    });

    it("includes partnerReferenceNumber in UPDATE payload from saved contact data", async () => {
      const machineWithPartnerRef = {
        ...defaultMachineState,
        context: {
          ...defaultMachineState.context,
          formData: {
            ...defaultMachineState.context.formData,
            contact: { partnerReferenceNumber: "REF-123" },
          },
        },
      };

      renderContact({ machineState: machineWithPartnerRef });

      await waitFor(() => {
        expect(mockSend).toHaveBeenCalledWith(
          expect.objectContaining({
            type: "UPDATE",
            section: "contact",
            data: expect.objectContaining({
              partnerReferenceNumber: "REF-123",
            }),
          })
        );
      });
    });

    it("should not overwrite contact if user already typed a value", async () => {
      const machineWithContact = {
        ...defaultMachineState,
        context: {
          ...defaultMachineState.context,
          formData: {
            ...defaultMachineState.context.formData,
            contact: { contact: "Already Typed", contactInfo: "some@info.com" },
          },
        },
      };

      renderContact({ machineState: machineWithContact });

      await waitFor(() => {
        expect(TechnicianManagementService.getContacts).toHaveBeenCalled();
      });

      const updateCalls = mockSend.mock.calls.filter(
        (call) => call[0]?.type === "UPDATE" && call[0]?.section === "contact"
      );
      const lastUpdate = updateCalls[updateCalls.length - 1]?.[0]?.data;
      expect(lastUpdate?.contact).toBe("Already Typed");
    });
  });
});
