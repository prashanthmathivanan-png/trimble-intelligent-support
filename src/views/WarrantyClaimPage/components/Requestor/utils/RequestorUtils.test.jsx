import { describe, it, expect, vi, beforeEach } from "vitest";
import { updateFieldsById, useRequestorForm } from "./RequestorUtils";
import TechnicianManagementService from "../../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import { isInternalUser } from "../../../../../utils/PermissionUtils/perm-utils";

// Mock dependencies
vi.mock(
  "../../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService",
);
vi.mock("../../../../../utils/PermissionUtils/perm-utils");

describe("RequestorUtils", () => {
  describe("updateFieldsById", () => {
    it("should update fields by ID with provided update functions", () => {
      const fields = [
        { id: "field1", value: "initial1", disabled: false },
        { id: "field2", value: "initial2", disabled: false },
        { id: "field3", value: "initial3", disabled: false },
      ];

      const fieldUpdates = {
        field1: (field) => {
          field.value = "updated1";
        },
        field2: (field) => {
          field.disabled = true;
        },
      };

      const result = updateFieldsById(fields, fieldUpdates);

      expect(result[0].value).toBe("updated1");
      expect(result[1].disabled).toBe(true);
      expect(result[2].value).toBe("initial3"); // Unchanged
    });

    it("should not modify original fields array", () => {
      const fields = [{ id: "field1", value: "original" }];

      const fieldUpdates = {
        field1: (field) => {
          field.value = "modified";
        },
      };

      updateFieldsById(fields, fieldUpdates);

      // Original should remain unchanged
      expect(fields[0].value).toBe("original");
    });

    it("should handle non-existent field IDs gracefully", () => {
      const fields = [{ id: "field1", value: "test" }];

      const fieldUpdates = {
        nonExistentField: (field) => {
          field.value = "should not crash";
        },
      };

      expect(() => updateFieldsById(fields, fieldUpdates)).not.toThrow();
    });

    it("should handle non-function update values", () => {
      const fields = [{ id: "field1", value: "test" }];

      const fieldUpdates = {
        field1: "not a function",
      };

      const result = updateFieldsById(fields, fieldUpdates);
      expect(result[0].value).toBe("test"); // Should remain unchanged
    });

    it("should handle empty fields array", () => {
      const fields = [];
      const fieldUpdates = {
        field1: (field) => {
          field.value = "test";
        },
      };

      const result = updateFieldsById(fields, fieldUpdates);
      expect(result).toEqual([]);
    });

    it("should handle empty fieldUpdates object", () => {
      const fields = [{ id: "field1", value: "test" }];
      const fieldUpdates = {};

      const result = updateFieldsById(fields, fieldUpdates);
      expect(result).toEqual(fields);
    });

    it("should handle multiple updates to the same field", () => {
      const fields = [{ id: "field1", value: "initial", disabled: false }];

      const fieldUpdates = {
        field1: (field) => {
          field.value = "updated";
          field.disabled = true;
        },
      };

      const result = updateFieldsById(fields, fieldUpdates);
      expect(result[0].value).toBe("updated");
      expect(result[0].disabled).toBe(true);
    });

    it("should handle nested object properties", () => {
      const fields = [
        {
          id: "field1",
          value: "test",
          metadata: { nested: "value" },
        },
      ];

      const fieldUpdates = {
        field1: (field) => {
          field.metadata.nested = "updated";
        },
      };

      const result = updateFieldsById(fields, fieldUpdates);
      expect(result[0].metadata.nested).toBe("updated");
    });
  });

  describe("useRequestorForm", () => {
    let mockComponentState;
    let mockStateSetters;
    let mockSend;
    let mockStaticFields;
    let mockValidationHelpers;

    beforeEach(() => {
      vi.clearAllMocks();

      // Mock isInternalUser
      isInternalUser.mockReturnValue(true);

      // Mock TechnicianManagementService
      TechnicianManagementService.getTechniciansByDistributorPartner = vi
        .fn()
        .mockResolvedValue({
          data: {
            technicians: [
              {
                name: "John Doe",
                email: "john@example.com",
                phone: "123-456-7890",
                certificationLevel: "Level 1",
              },
            ],
            pagination: {
              currentPage: 1,
              totalPages: 1,
              hasNextPage: false,
            },
          },
        });

      TechnicianManagementService.getTechniciansByName = vi
        .fn()
        .mockResolvedValue({
          data: {
            technicians: [],
            pagination: {
              currentPage: 1,
              totalPages: 1,
              hasNextPage: false,
            },
          },
        });

      TechnicianManagementService.getTechniciansByEmail = vi
        .fn()
        .mockResolvedValue({
          data: {
            technicians: [],
            pagination: {
              currentPage: 1,
              totalPages: 1,
              hasNextPage: false,
            },
          },
        });

      TechnicianManagementService.getDistributorPartners = vi
        .fn()
        .mockResolvedValue({
          data: {
            distributorPartners: [],
            pagination: {
              currentPage: 1,
              totalPages: 1,
              hasNextPage: false,
            },
          },
        });

      TechnicianManagementService.getContacts = vi.fn().mockResolvedValue({
        data: {
          contacts: [],
          pagination: {
            currentPage: 1,
            totalPages: 1,
            hasNextPage: false,
          },
        },
      });

      mockComponentState = {
        formValues: {
          requestorType: "internal",
          distributorPartnerName: "",
          distributorPartnerEmail: "",
          technicianName: "",
          technicianEmail: "",
          technicianPhone: "",
          technicianCertificationLevel: "",
          contactName: "",
          contactEmail: "",
          contactPhone: "",
        },
        contactOptions: [],
        technicianNameOptions: [],
        technicianEmailOptions: [],
        allTechniciansData: [],
        isDistributionPartnerModalOpen: false,
        isContactModalOpen: false,
        productModelName: "",
        machineState: {},
        loadingStates: {
          technicianName: false,
          technicianEmail: false,
          distributorPartner: false,
          contact: false,
        },
        technicianNamePagination: {
          currentPage: 0,
          hasNextPage: false,
          isLoadingMore: false,
        },
        technicianEmailPagination: {
          currentPage: 0,
          hasNextPage: false,
          isLoadingMore: false,
        },
      };

      mockStateSetters = {
        setFormValues: vi.fn(),
        setContactOptions: vi.fn(),
        setTechnicianNameOptions: vi.fn(),
        setTechnicianEmailOptions: vi.fn(),
        setAllTechniciansData: vi.fn(),
        setIsDistributionPartnerModalOpen: vi.fn(),
        setIsContactModalOpen: vi.fn(),
        setProductModelName: vi.fn(),
        setLoadingStates: vi.fn(),
        setTechnicianNamePagination: vi.fn(),
        setTechnicianEmailPagination: vi.fn(),
      };

      mockSend = vi.fn();

      mockStaticFields = [
        {
          id: "requestorType",
          label: "Requestor Type",
          type: "select",
          value: "",
        },
        {
          id: "distributorPartnerName",
          label: "Distributor Partner Name",
          type: "text",
          value: "",
        },
        {
          id: "technicianName",
          label: "Technician Name",
          type: "autocomplete",
          value: "",
        },
      ];

      mockValidationHelpers = {
        getValidationState: vi.fn().mockReturnValue({ isValid: true }),
        setFieldTouched: vi.fn(),
        validateField: vi.fn(),
      };
    });

    it("should return an object with handlers and fields", () => {
      const result = useRequestorForm(
        mockComponentState,
        mockStateSetters,
        mockSend,
        mockStaticFields,
        mockValidationHelpers,
      );

      expect(result).toHaveProperty("handlers");
      expect(result).toHaveProperty("fields");
      expect(typeof result.handlers).toBe("object");
      expect(Array.isArray(result.fields)).toBe(true);
    });

    it("should configure fields based on component state", () => {
      const result = useRequestorForm(
        mockComponentState,
        mockStateSetters,
        mockSend,
        mockStaticFields,
        mockValidationHelpers,
      );

      expect(result.fields).toBeDefined();
      expect(result.fields.length).toBeGreaterThan(0);
    });

    it("should return handlers object with expected methods", () => {
      const result = useRequestorForm(
        mockComponentState,
        mockStateSetters,
        mockSend,
        mockStaticFields,
        mockValidationHelpers,
      );

      expect(result.handlers).toBeDefined();
      expect(typeof result.handlers).toBe("object");
    });

    it("should handle internal requestor type", () => {
      mockComponentState.formValues.requestorType = "internal";

      const result = useRequestorForm(
        mockComponentState,
        mockStateSetters,
        mockSend,
        mockStaticFields,
        mockValidationHelpers,
      );

      expect(result).toBeDefined();
      expect(result.fields).toBeDefined();
    });

    it("should handle external requestor type", () => {
      mockComponentState.formValues.requestorType = "external";

      const result = useRequestorForm(
        mockComponentState,
        mockStateSetters,
        mockSend,
        mockStaticFields,
        mockValidationHelpers,
      );

      expect(result).toBeDefined();
      expect(result.fields).toBeDefined();
    });

    it("should work without validation helpers", () => {
      expect(() =>
        useRequestorForm(
          mockComponentState,
          mockStateSetters,
          mockSend,
          mockStaticFields,
          null,
        ),
      ).not.toThrow();
    });

    it("should work with empty static fields", () => {
      const result = useRequestorForm(
        mockComponentState,
        mockStateSetters,
        mockSend,
        [],
        mockValidationHelpers,
      );

      expect(result.fields).toEqual([]);
    });

    it("should handle missing state setters gracefully", () => {
      const incompleteSetters = {
        setRequestorType: vi.fn(),
      };

      expect(() =>
        useRequestorForm(
          mockComponentState,
          incompleteSetters,
          mockSend,
          mockStaticFields,
          mockValidationHelpers,
        ),
      ).not.toThrow();
    });
  });
});
