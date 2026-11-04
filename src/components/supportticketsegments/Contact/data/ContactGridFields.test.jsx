import { describe, it, expect } from "vitest";
import { contactGridFields, contactSections } from "./ContactGridFields";

describe("contactGridFields", () => {
  it("defines distribution partner + contact fields only", () => {
    const ids = contactGridFields.map((f) => f.id);
    expect(ids).toEqual([
      "distributionPartner",
      "distributionPartnerInfo",
      "contact",
      "contactInfo",
      "partnerReferenceNumber",
    ]);
  });

  it("has searchable text inputs for distributionPartner and contact", () => {
    const dp = contactGridFields.find((f) => f.id === "distributionPartner");
    const contact = contactGridFields.find((f) => f.id === "contact");
    expect(dp.type).toBe("text");
    expect(dp.iconForSearch).toBe(true);
    expect(contact.type).toBe("text");
    expect(contact.iconForSearch).toBe(true);
  });

  it("uses info fields for the read-only details", () => {
    expect(contactGridFields.find((f) => f.id === "distributionPartnerInfo").type).toBe("info");
    expect(contactGridFields.find((f) => f.id === "contactInfo").type).toBe("info");
  });

  it("does not contain technician fields", () => {
    const ids = contactGridFields.map((f) => f.id);
    expect(ids).not.toContain("technicianName");
    expect(ids).not.toContain("technicianEmail");
  });

  it("defines partner reference number in the customer section", () => {
    const partnerRef = contactGridFields.find((f) => f.id === "partnerReferenceNumber");
    expect(partnerRef).toMatchObject({
      label: "Partner Reference Number",
      type: "text",
      section: "customer",
      fullWidth: true,
    });
  });

  it("groups requestor lookup fields into contact and partner ref into customer", () => {
    const contactIds = contactGridFields.filter((f) => f.section === "contact").map((f) => f.id);
    const customerIds = contactGridFields.filter((f) => f.section === "customer").map((f) => f.id);
    expect(contactIds).toEqual([
      "distributionPartner",
      "distributionPartnerInfo",
      "contact",
      "contactInfo",
    ]);
    expect(customerIds).toEqual(["partnerReferenceNumber"]);
  });

  it("provides section metadata", () => {
    expect(contactSections.contact.id).toBe("contact");
    expect(contactSections.contact.title).toBe("Requestor");
    expect(contactSections.customer.id).toBe("customer");
    expect(contactSections.customer.title).toBe("Customer");
  });
});
