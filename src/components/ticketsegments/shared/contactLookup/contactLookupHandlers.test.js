import { describe, it, expect, vi, beforeEach } from "vitest";
import TechnicianManagementService from "../../../../services/AccountManagementServices/technicianManagementService";
import { isInternalUser } from "../../../../utils/PermissionUtils/perm-utils";
import { isTextOnly } from "../../../../utils/RegexUtils/regexUtils";
import {
  formatContactInfo,
  formatDistributionPartnerInfo,
  fetchExternalUserDefaults,
  createDistributionPartnerInputHandler,
  createContactInputHandler,
  createOpenDistributionPartnerModal,
  createDistributionPartnerSelectHandler,
  createOpenContactModal,
  createContactSelectHandler,
  getContactFieldUpdates,
} from "./contactLookupHandlers";

vi.mock("../../../../services/AccountManagementServices/technicianManagementService", () => ({
  default: {
    getDistributorPartners: vi.fn(),
    getContacts: vi.fn(),
  },
}));

vi.mock("../../../../utils/PermissionUtils/perm-utils", () => ({
  isInternalUser: vi.fn(),
}));

vi.mock("../../../../utils/RegexUtils/regexUtils", () => ({
  isTextOnly: vi.fn(),
}));

describe("contactLookupHandlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isInternalUser.mockReturnValue(true);
    isTextOnly.mockReturnValue(true);
  });

  it("formats contact info with email and phone", () => {
    const formatted = formatContactInfo({ email: "jane@test.com", phone: "555-1234" });
    expect(formatted).toBe("jane@test.com\n555-1234");
  });

  it("formats distribution partner info from billing address", () => {
    const formatted = formatDistributionPartnerInfo({
      billingAddress: {
        street: "123 Main St",
        city: "Austin",
        state: "TX",
        postalCode: "78701",
        country: "USA",
      },
    });
    expect(formatted).toBe("123 Main St\nAustin\nTX\n78701\nUSA");
  });

  it("returns empty distribution partner info for invalid address", () => {
    expect(formatDistributionPartnerInfo({ billingAddress: null })).toBe("");
  });

  it("fetchExternalUserDefaults sets partner and contact defaults", async () => {
    const setFormValues = vi.fn();
    TechnicianManagementService.getDistributorPartners.mockResolvedValue({
      data: [
        {
          name: "Dealer One",
          fchPartyId: "PART-1",
          billingAddress: { street: "Addr1", city: "Town" },
        },
      ],
    });
    TechnicianManagementService.getContacts.mockResolvedValue({
      data: [{ firstName: "Jane", lastName: "Smith", email: "jane@test.com", phone: "555-1000" }],
    });

    fetchExternalUserDefaults({ accountId: "ACC-1", setFormValues });
    await Promise.resolve();
    await Promise.resolve();

    expect(TechnicianManagementService.getDistributorPartners).toHaveBeenCalledWith({
      accountNumber: "ACC-1",
    });
    expect(TechnicianManagementService.getContacts).toHaveBeenCalledWith({
      accountId: "PART-1",
      page: 1,
      limit: 1,
    });
    expect(setFormValues).toHaveBeenCalled();
  });

  it("fetchExternalUserDefaults swallows distributor lookup failures", async () => {
    const setFormValues = vi.fn();
    TechnicianManagementService.getDistributorPartners.mockRejectedValue(new Error("network"));

    fetchExternalUserDefaults({ accountId: "ACC-ERR", setFormValues });
    await Promise.resolve();

    expect(setFormValues).not.toHaveBeenCalled();
  });

  it("createDistributionPartnerInputHandler clears dependent fields and closes modal", () => {
    const setFormValues = vi.fn();
    const send = vi.fn();
    const clearFieldMessage = vi.fn();
    const setFieldInfo = vi.fn();

    const handler = createDistributionPartnerInputHandler({
      setFormValues,
      send,
      validationHelpers: { clearFieldMessage, setFieldInfo },
      additionalClearKeys: ["technician"],
    });

    handler({ target: { value: "Dealer X" } });

    const updater = setFormValues.mock.calls[0][0];
    const next = updater({ technician: "old" });
    expect(next.distributionPartner).toBe("Dealer X");
    expect(next.contact).toBe("");
    expect(next.technician).toBe("");
    expect(clearFieldMessage).toHaveBeenCalledWith("distributionPartner");
    expect(clearFieldMessage).toHaveBeenCalledWith("contact");
    expect(clearFieldMessage).toHaveBeenCalledWith("technician");
    expect(setFieldInfo).toHaveBeenCalledWith(
      "distributionPartner",
      "Press 'Enter' to search the Distribution Partner"
    );
    expect(send).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
  });

  it("createContactInputHandler sets field error when value is not text-only", () => {
    isTextOnly.mockReturnValue(false);
    const setFormValues = vi.fn();
    const send = vi.fn();
    const setFieldError = vi.fn();
    const clearFieldMessage = vi.fn();

    const handler = createContactInputHandler({
      setFormValues,
      send,
      validationHelpers: { setFieldError, clearFieldMessage },
    });

    handler({ target: { value: "John123" } });
    expect(setFieldError).toHaveBeenCalledWith("contact", "Only letters and spaces allowed");
    expect(clearFieldMessage).toHaveBeenCalledWith("contact");
    expect(send).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
  });

  it("createContactInputHandler sets field info for valid text", () => {
    isTextOnly.mockReturnValue(true);
    const setFormValues = vi.fn();
    const send = vi.fn();
    const setFieldInfo = vi.fn();

    const handler = createContactInputHandler({
      setFormValues,
      send,
      validationHelpers: { setFieldInfo },
    });

    handler({ target: { value: "Jane Smith" } });
    expect(setFieldInfo).toHaveBeenCalledWith("contact", "Press 'Enter' to search the Contact");
  });

  it("createOpenDistributionPartnerModal opens modal when search value exists", () => {
    const send = vi.fn();
    const onSelect = vi.fn();
    const opener = createOpenDistributionPartnerModal({
      getFormValues: () => ({ distributionPartner: "Dealer X" }),
      send,
      onSelect,
    });

    opener();

    expect(send).toHaveBeenCalledWith({
      type: "OPEN_MODAL",
      modal: "distributionPartner",
      data: { searchValue: "Dealer X" },
      modalHandlers: { onSelect },
    });
  });

  it("createDistributionPartnerSelectHandler applies selected partner and clears contact", () => {
    const setFormValues = vi.fn();
    const send = vi.fn();
    const clearFieldMessage = vi.fn();
    const onSelect = createDistributionPartnerSelectHandler({
      setFormValues,
      send,
      validationHelpers: { clearFieldMessage },
      additionalClearKeys: ["technician"],
    });

    onSelect({
      name: "Dealer Y",
      data: {
        fchPartyId: "PART-2",
        billingAddress: { street: "42 Road", city: "Dallas" },
      },
    });

    const updater = setFormValues.mock.calls[0][0];
    const next = updater({ contact: "old", technician: "t1" });
    expect(next.distributionPartner).toBe("Dealer Y");
    expect(next.distributionPartnerAccountId).toBe("PART-2");
    expect(next.contact).toBe("");
    expect(next.technician).toBe("");
    expect(clearFieldMessage).toHaveBeenCalledWith("distributionPartner");
    expect(send).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
  });

  it("createOpenContactModal blocks internal user without partner account", () => {
    isInternalUser.mockReturnValue(true);
    const setFieldError = vi.fn();
    const send = vi.fn();
    const opener = createOpenContactModal({
      getFormValues: () => ({ contact: "Jane", distributionPartnerAccountId: "" }),
      send,
      onSelect: vi.fn(),
      validationHelpers: { setFieldError },
    });

    opener();

    expect(setFieldError).toHaveBeenCalledWith(
      "contact",
      "Please select a Distribution Partner before searching for contacts."
    );
    expect(send).not.toHaveBeenCalled();
  });

  it("createOpenContactModal opens modal when prerequisites pass", () => {
    isInternalUser.mockReturnValue(true);
    const send = vi.fn();
    const onSelect = vi.fn();
    const opener = createOpenContactModal({
      getFormValues: () => ({
        contact: "Jane",
        distributionPartnerAccountId: "PART-3",
      }),
      send,
      onSelect,
      validationHelpers: {},
    });

    opener();

    expect(send).toHaveBeenCalledWith({
      type: "OPEN_MODAL",
      modal: "contact",
      data: {
        searchValue: "Jane",
        accountId: "PART-3",
      },
      modalHandlers: { onSelect },
    });
  });

  it("createContactSelectHandler sets selected contact info and closes modal", () => {
    const setFormValues = vi.fn();
    const send = vi.fn();
    const clearFieldMessage = vi.fn();
    const onSelect = createContactSelectHandler({
      setFormValues,
      send,
      validationHelpers: { clearFieldMessage },
    });

    onSelect({
      fullName: "Jane Smith",
      email: "jane@test.com",
      phone: "555-2000",
    });

    const updater = setFormValues.mock.calls[0][0];
    const next = updater({});
    expect(next.contact).toBe("Jane Smith");
    expect(next.contactInfo).toBe("jane@test.com\n555-2000");
    expect(clearFieldMessage).toHaveBeenCalledWith("contact");
    expect(send).toHaveBeenCalledWith({ type: "CLOSE_MODAL" });
  });

  it("getContactFieldUpdates configures disabled/icon states by user type and selection", () => {
    isInternalUser.mockReturnValue(true);
    const updates = getContactFieldUpdates({
      formValues: {
        distributionPartner: "Dealer",
        distributionPartnerAccountId: "PART-4",
        contact: "Jane",
      },
      handleDistributionPartnerInput: vi.fn(),
      handleOpenDistributionPartnerModal: vi.fn(),
      handleContactInput: vi.fn(),
      handleOpenContactModal: vi.fn(),
      isCaseData: false,
      sectionIsDisabled: false,
    });

    const distributionPartnerField = {};
    const contactField = {};
    updates.distributionPartner(distributionPartnerField);
    updates.contact(contactField);

    expect(distributionPartnerField.disabled).toBe(false);
    expect(distributionPartnerField.iconForSearch).toBe(true);
    expect(contactField.disabled).toBe(false);
    expect(contactField.iconForSearch).toBe(true);
  });

  it("getContactFieldUpdates disables lookup fields in case view mode", () => {
    isInternalUser.mockReturnValue(true);
    const updates = getContactFieldUpdates({
      formValues: {
        distributionPartner: "Dealer",
        distributionPartnerAccountId: "PART-4",
        contact: "Jane",
      },
      handleDistributionPartnerInput: vi.fn(),
      handleOpenDistributionPartnerModal: vi.fn(),
      handleContactInput: vi.fn(),
      handleOpenContactModal: vi.fn(),
      isCaseData: true,
      sectionIsDisabled: false,
    });

    const distributionPartnerField = {};
    const contactField = {};
    updates.distributionPartner(distributionPartnerField);
    updates.contact(contactField);

    expect(distributionPartnerField.disabled).toBe(true);
    expect(distributionPartnerField.iconForSearch).toBe(true);
    expect(contactField.disabled).toBe(true);
    expect(contactField.iconForSearch).toBe(true);
  });

  it("getContactFieldUpdates disables contact when section is disabled", () => {
    isInternalUser.mockReturnValue(true);
    const updates = getContactFieldUpdates({
      formValues: {
        distributionPartner: "Dealer",
        distributionPartnerAccountId: "PART-4",
        contact: "Jane",
      },
      handleDistributionPartnerInput: vi.fn(),
      handleOpenDistributionPartnerModal: vi.fn(),
      handleContactInput: vi.fn(),
      handleOpenContactModal: vi.fn(),
      isCaseData: false,
      sectionIsDisabled: true,
    });

    const contactField = {};
    updates.contact(contactField);
    expect(contactField.disabled).toBe(true);
  });
});
