import { describe, it, expect, vi, beforeEach } from "vitest";

const mockDownloadPdf = vi.fn().mockResolvedValue("Case-CASE-7.pdf");
const mockFetchComments = vi.fn().mockResolvedValue([]);
const mockFetchEmails = vi.fn().mockResolvedValue([]);

vi.mock("../adapters/pdfmakeAdapter", () => ({
  downloadPdf: (...args) => mockDownloadPdf(...args),
}));

vi.mock("./fetchCaseSideData", () => ({
  fetchCasePdfComments: (...args) => mockFetchComments(...args),
  fetchCasePdfEmails: (...args) => mockFetchEmails(...args),
}));

import { downloadCasePdfFromModel, runCasePdfExport } from "./runCasePdfExport";

describe("runCasePdfExport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDownloadPdf.mockResolvedValue("Case-CASE-7.pdf");
  });

  it("downloads a normalized model via the pdf adapter", async () => {
    const fileName = await downloadCasePdfFromModel({
      source: "case",
      documentId: "CASE-7",
      title: "Warranty Claim Case #CASE-7",
      sections: { productInformation: { serialNumber: "S" } },
    });

    expect(mockDownloadPdf).toHaveBeenCalledWith(
      expect.objectContaining({ pageOrientation: "portrait" }),
      "Case-CASE-7.pdf"
    );
    expect(fileName).toBe("Case-CASE-7.pdf");
  });

  it("normalizes ticket data and fetches selected side data", async () => {
    await runCasePdfExport({
      ticketData: {
        caseNumber: "CASE-7",
        productInformation: { serialNumber: "SN" },
        problemDescription: { subject: "Issue" },
        requestor: {},
        expenses: {},
      },
      caseType: "Dealer Warranty Claim",
      caseId: "CASE-7",
      include: { caseData: true, comments: true, emails: true },
    });

    expect(mockFetchComments).toHaveBeenCalledWith("CASE-7");
    expect(mockFetchEmails).toHaveBeenCalledWith("CASE-7");
    expect(mockDownloadPdf).toHaveBeenCalled();
  });

  it("rejects when no sections are selected", async () => {
    await expect(
      runCasePdfExport({
        ticketData: { caseNumber: "CASE-7" },
        caseType: "Dealer Warranty Claim",
        caseId: "CASE-7",
        include: { caseData: false, comments: false, emails: false },
      })
    ).rejects.toThrow("Select at least one section to export.");
  });

  it("clears case sections when caseData is not selected", async () => {
    await runCasePdfExport({
      ticketData: {
        caseNumber: "CASE-7",
        productInformation: { serialNumber: "SN" },
      },
      caseType: "Dealer Warranty Claim",
      caseId: "CASE-7",
      include: { caseData: false, comments: true, emails: false },
    });

    const docDefinition = mockDownloadPdf.mock.calls[0][0];
    expect(JSON.stringify(docDefinition.content)).not.toContain("SN");
    expect(JSON.stringify(docDefinition.content)).toContain("No comments for this case.");
  });
});
