import { rmaRequestorGridFields, rmaRequestorSections } from "./RmaRequestorGridFields";

describe("rmaRequestorGridFields", () => {
  const findField = (id) => rmaRequestorGridFields.find((f) => f.id === id);

  it("includes distributionPartner, contact, returnAddress, and partnerReferenceNumber", () => {
    expect(findField("distributionPartner")).toBeDefined();

    expect(findField("contact")).toBeDefined();

    expect(findField("returnAddress")).toBeDefined();

    expect(findField("partnerReferenceNumber")).toBeDefined();
  });

  it("orders fields as DP, contact, return address composite, then partner reference", () => {
    const fieldIds = rmaRequestorGridFields.map((field) => field.id);

    expect(fieldIds).toEqual([
      "distributionPartner",

      "distributionPartnerInfo",

      "contact",

      "contactInfo",

      "returnAddress",

      "partnerReferenceNumber",
    ]);
  });

  it("uses composite return address field spanning full width", () => {
    expect(findField("returnAddress").type).toBe("returnAddressComposite");

    expect(findField("returnAddress").fullWidth).toBe(true);

    expect(findField("returnAddress").label).toBe("Return Address");
  });

  it("assigns requestor and customer sections", () => {
    const requestorFields = rmaRequestorGridFields.filter((field) => field.section === "requestor");

    const customerFields = rmaRequestorGridFields.filter((field) => field.section === "customer");

    expect(requestorFields.map((field) => field.id)).toEqual([
      "distributionPartner",

      "distributionPartnerInfo",

      "contact",

      "contactInfo",

      "returnAddress",
    ]);

    expect(customerFields.map((field) => field.id)).toEqual(["partnerReferenceNumber"]);

    expect(rmaRequestorSections.requestor.title).toBe("Requestor");

    expect(rmaRequestorSections.customer.title).toBe("Customer");
  });
});
