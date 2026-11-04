import { describe, it, expect } from "vitest";
import { buildCasePdfDocument } from "./casePdfDocument";
import { buildCasePdfSections, buildLabelValueRow } from "./caseSectionBuilders";
import {
  COPYRIGHT_NOTICE,
  FOOTER_PROGRAM_NOTICE,
  LABEL_COLUMN_WIDTH,
  COLON_COLUMN_WIDTH,
  TRIMBLE_BLUE,
} from "../core/policyConfig";

describe("casePdfDocument", () => {
  const sampleModel = {
    source: "case",
    documentId: "CASE-200",
    caseType: "Dealer Warranty Claim",
    title: "Warranty Claim Case #CASE-200",
    statusLabel: "Open",
    meta: { origin: "SEP", mtpCaseNumber: "", submittedAt: "2026-02-01" },
    sections: {
      productInformation: {
        serialNumber: "SN-99",
        partNumber: "PN-99",
      },
      problemDescription: {
        subject: "Unit failure",
        failureDescription: "Does not power on",
      },
    },
  };

  it("uses the Trimble logo as the repeating page header", () => {
    const doc = buildCasePdfDocument(sampleModel, {
      images: { trimbleLogo: "data:image/png;base64,abc" },
    });

    const header = doc.header();
    expect(header.image).toBe("trimbleLogo");
    expect(JSON.stringify(doc.content)).not.toContain("trimbleLogo");
  });

  it("puts the centered TIS notice in the footer", () => {
    const doc = buildCasePdfDocument(sampleModel);
    const footer = doc.footer(2, 5);

    expect(footer.stack[0].text).toBe(FOOTER_PROGRAM_NOTICE);
    expect(footer.stack[1].text).toBe(COPYRIGHT_NOTICE);
    expect(footer.stack[2].text).toBe("Page 2 of 5");
    expect(doc.styles.footerLegal.alignment).toBe("center");
    expect(doc.styles.footerLegal.fontSize).toBe(8);
    expect(doc.styles.footerLegal.color).toBe("#757575");
  });

  it("uses Open Sans body styles and Trimble blue for titles", () => {
    const doc = buildCasePdfDocument(sampleModel);
    expect(doc.defaultStyle.font).toBe("OpenSans");
    expect(doc.styles.documentTitle.color).toBe(TRIMBLE_BLUE);
    expect(doc.styles.sectionHeader.color).toBe(TRIMBLE_BLUE);
  });

  it("includes title in masthead content", () => {
    const doc = buildCasePdfDocument(sampleModel, {
      images: { trimbleLogo: "data:image/png;base64,abc" },
    });

    expect(JSON.stringify(doc.content)).toContain("Warranty Claim Case #CASE-200");
  });
});

describe("caseSectionBuilders", () => {
  it("builds Atlas-style colon-aligned label value rows", () => {
    const row = buildLabelValueRow("Serial Number", "SN-1");
    expect(row.columns[0].width).toBe(LABEL_COLUMN_WIDTH);
    expect(row.columns[0].text).toBe("Serial Number");
    expect(row.columns[1].width).toBe(COLON_COLUMN_WIDTH);
    expect(row.columns[1].text).toBe(":");
    expect(row.columns[2].text).toBe("SN-1");
  });

  it("places resolution and expense sections before other case sections", () => {
    const content = buildCasePdfSections({
      sections: {
        productInformation: { serialNumber: "SN-1" },
        problemDescription: { subject: "Failure" },
        expenses: {
          partsTable: [
            {
              partNumber: "P-1",
              partDescription: "Board",
              quantity: 1,
              unitPrice: 10,
              totalPartCost: 10,
              partReturn: "No",
            },
          ],
        },
        resolution: {
          dateApprovedAndClosed: "1 Jan - 2 Jan",
          totalParts: "$10.00",
          totalOtherCosts: "$0.00",
          totalLabor: "$20.00",
          totalAmount: "$30.00",
        },
      },
      attachments: [],
    });

    const sectionHeaders = content
      .filter((node) => node.style === "sectionHeader")
      .map((node) => node.text);

    expect(sectionHeaders.slice(0, 3)).toEqual(["Resolution", "Expenses", "Product Information"]);
  });

  it("orders resolution amount fields explicitly after other resolution fields", () => {
    const content = buildCasePdfSections({
      sections: {
        resolution: {
          totalAmount: "$30.00",
          dateApprovedAndClosed: "1 Jan - 2 Jan",
          totalParts: "$10.00",
          totalLabor: "$20.00",
          totalOtherCosts: "$0.00",
        },
      },
      attachments: [],
    });

    const labels = content.filter((node) => node.columns).map((node) => node.columns[0].text);

    expect(labels).toEqual([
      "Date Approved - Date Closed",
      "Total Parts",
      "Total Other Costs",
      "Total Labor",
      "Total Amount",
    ]);
  });

  it("omits logic-only fields that are not shown in the UI", () => {
    const content = buildCasePdfSections({
      caseType: "RMA Repair",
      sections: {
        rmaCaseType: {
          selectedCaseType: "RMA Repair",
          outOfBoxFailure: true,
          resolvedCaseType: "RMA Repair",
          baseCaseType: "RMA Repair",
          doaFlipped: true,
        },
        rmaProductInformation: {
          serialNumber: "SN-1",
          partNumber: "PN-1",
          productName: "Device",
          distributionPartnerAccountId: "ACC-9",
          serialized: true,
        },
      },
      attachments: [],
    });

    const serialized = JSON.stringify(content);
    expect(serialized).toContain("Request");
    expect(serialized).toContain("RMA Repair");
    expect(serialized).toContain("Out of Box Failure/ Failure within 30 Days after Sale?");
    expect(serialized).toContain("Serial Number");
    expect(serialized).toContain("SN-1");
    expect(serialized).not.toContain("resolvedCaseType");
    expect(serialized).not.toContain("baseCaseType");
    expect(serialized).not.toContain("doaFlipped");
    expect(serialized).not.toContain("distributionPartnerAccountId");
    expect(serialized).not.toContain("Serialized");
  });

  it("formats expense currency cells with the case currency code", () => {
    const content = buildCasePdfSections({
      sections: {
        expenses: {
          accountRates: { currency: "EUR" },
          partsTable: [
            {
              partNumber: "P-1",
              partDescription: "Board",
              quantity: 1,
              unitPrice: 10,
              totalPartCost: 10,
              partReturn: "No",
            },
          ],
          laborTable: [],
          chargesTable: [],
        },
      },
      attachments: [],
    });

    const serialized = JSON.stringify(content);
    expect(serialized).toContain("€");
    expect(serialized).toContain("10.00");
    expect(serialized).not.toMatch(/\$10/);
  });

  it("includes adjusted hours in the warranty labor table", () => {
    const content = buildCasePdfSections({
      sections: {
        expenses: {
          accountRates: { currency: "USD" },
          partsTable: [],
          laborTable: [
            {
              requestedLabourHours: "2.00",
              actualLabourHours: "2.00",
              adjustedHours: "1.50",
              labourChargePerHour: 40,
              adjustedAmount: "60.00",
            },
          ],
          chargesTable: [],
        },
      },
      attachments: [],
    });

    const serialized = JSON.stringify(content);
    expect(serialized).toContain("Adjusted Hours");
    expect(serialized).toContain("1.50");
    expect(serialized).toContain("$60.00");
  });

  it("renders RMA return address recipient and address fields", () => {
    const content = buildCasePdfSections({
      sections: {
        rmaRequestor: {
          contact: "Dealer Contact",
          returnAddress: {
            addressId: "ADDR-1",
            recipientName: "Acme Warehouse",
            addressLine1: "123 Main St",
            addressLine2: "Suite 4",
            city: "Denver",
            state: "CO",
            postalCode: "80202",
            countryName: "United States",
            saveToAccountProfile: false,
          },
          returnAddressInfo: "should not duplicate",
        },
      },
      attachments: [],
    });

    const serialized = JSON.stringify(content);
    expect(serialized).toContain("Return Recipient");
    expect(serialized).toContain("Acme Warehouse");
    expect(serialized).toContain("123 Main St");
    expect(serialized).toContain("Denver");
    expect(serialized).toContain("United States");
    expect(serialized).not.toContain("ADDR-1");
    expect(serialized).not.toContain("should not duplicate");
  });

  it("renders RMA expense labor and charge columns from the RMA data shape", () => {
    const content = buildCasePdfSections({
      sections: {
        rmaExpenses: {
          accountRates: { currency: "USD" },
          partsTable: [],
          laborTable: [
            {
              laborHours: "1.50",
              labourChargePerHour: 40,
              totalLaborCost: "60.00",
            },
          ],
          chargesTable: [{ expenseType: "Freight", total: 25 }],
        },
      },
      attachments: [],
    });

    const serialized = JSON.stringify(content);
    expect(serialized).toContain("Labor Hours");
    expect(serialized).toContain("1.50");
    expect(serialized).toContain("Freight");
    expect(serialized).toContain("$25.00");
    expect(serialized).not.toContain("Requested Hours");
  });

  it("renders expense tables", () => {
    const content = buildCasePdfSections({
      sections: {
        expenses: {
          partsTable: [
            {
              partNumber: "P-1",
              partDescription: "Board",
              quantity: 1,
              unitPrice: 10,
              totalPartCost: 10,
              partReturn: "No",
            },
          ],
          laborTable: [],
          chargesTable: [],
        },
      },
      attachments: [],
    });

    const serialized = JSON.stringify(content);
    expect(serialized).toContain("Parts");
    expect(serialized).toContain("P-1");
    expect(serialized).toContain("Expenses");
  });

  it("builds comments and emails sections when provided", () => {
    const content = buildCasePdfSections({
      sections: {},
      attachments: [],
      includeComments: true,
      comments: [],
      includeEmails: true,
      emails: [],
    });

    expect(JSON.stringify(content)).toContain("No comments for this case.");
    expect(JSON.stringify(content)).toContain("No emails for this case.");
  });

  it("wraps long subject values in the value column without overflowing fixed label width", () => {
    const longSubject =
      "ThisIsAVeryLongSubjectWithoutSpacesThatShouldSoftWrapInsideTheValueColumnOfTheReport";
    const row = buildLabelValueRow("Subject", longSubject);

    expect(row.columns[0].width).toBe(LABEL_COLUMN_WIDTH);
    expect(row.columns[2].width).toBe("*");
    expect(row.columns[2].text).toContain("\u200B");
    expect(row.columnGap).toBe(4);
  });

  it("renders simplified email fields only", () => {
    const content = buildCasePdfSections({
      sections: {},
      attachments: [],
      emails: [
        {
          subject: "Thread subject",
          fromAddress: "from@example.com",
          to: "to@example.com",
          createdAt: "2026-10-07T13:12:11Z",
          replies: [
            {
              fromAddress: "from@example.com",
              to: "to@example.com",
              subject: "Re: Thread subject",
              createdAt: "2026-10-07T13:12:11Z",
              body: "Hello body",
            },
          ],
        },
      ],
    });

    const labels = content.filter((node) => node.columns).map((node) => node.columns[0].text);
    expect(labels).toEqual(["From", "To", "Date", "Subject", "Body"]);
    expect(JSON.stringify(content)).not.toContain("Message 1");
    expect(JSON.stringify(content)).not.toContain("From Email");
    expect(JSON.stringify(content)).toContain("from@example.com");
    expect(JSON.stringify(content)).toContain("to@example.com");
    expect(JSON.stringify(content)).toContain("Hello body");
    expect(JSON.stringify(content)).not.toMatch(/2026-10-07T13:12:11Z/);
  });

  it("soft-wraps long email subject and body values", () => {
    const longSubject =
      "ThisIsAVeryLongEmailSubjectWithoutSpacesThatShouldSoftWrapInsideTheValueColumn";
    const content = buildCasePdfSections({
      sections: {},
      attachments: [],
      emails: [
        {
          replies: [
            {
              fromAddress: "from@example.com",
              to: "to@example.com",
              subject: longSubject,
              createdAt: "2026-10-07T13:12:11Z",
              body: longSubject,
            },
          ],
        },
      ],
    });

    const valueTexts = content.filter((node) => node.columns).map((node) => node.columns[2].text);
    expect(valueTexts.some((text) => String(text).includes("\u200B"))).toBe(true);
  });

  it("uses matching body font size for expense table text", () => {
    const doc = buildCasePdfDocument({
      source: "case",
      documentId: "CASE-1",
      title: "Case #CASE-1",
      sections: {
        expenses: {
          partsTable: [{ partNumber: "P-1", partDescription: "Board", quantity: 1 }],
        },
      },
      attachments: [],
    });

    expect(doc.styles.tableCell.fontSize).toBe(doc.styles.value.fontSize);
    expect(doc.styles.tableHeader.fontSize).toBe(doc.styles.value.fontSize);
    expect(doc.styles.subSectionHeader.fontSize).toBe(doc.styles.value.fontSize);
    expect(doc.styles.tableCell.color).toBe("#000000");
  });

  it("formats exported timestamp without ISO T/Z notation", () => {
    const doc = buildCasePdfDocument({
      source: "case",
      documentId: "CASE-1",
      title: "Case #CASE-1",
      sections: {},
      attachments: [],
      meta: { submittedAt: "2026-10-07T13:12:11Z" },
    });

    const serialized = JSON.stringify(doc.content);
    expect(serialized).toMatch(/Exported/);
    expect(serialized).not.toMatch(/Exported","[^"]*T[^"]*Z/);
    expect(serialized).toMatch(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/);
  });
});
