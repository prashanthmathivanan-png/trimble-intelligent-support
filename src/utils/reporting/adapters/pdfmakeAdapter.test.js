import { describe, it, expect, vi, beforeEach } from "vitest";

const mockDownload = vi.fn().mockResolvedValue(undefined);
const mockCreatePdf = vi.fn(() => ({ download: mockDownload }));

vi.mock("pdfmake/build/pdfmake", () => ({
  default: {
    createPdf: (...args) => mockCreatePdf(...args),
  },
}));

vi.mock("../core/registerFonts", () => ({
  ensurePdfFontsRegistered: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../core/assets", () => ({
  ensureReportingImages: vi.fn().mockResolvedValue({
    trimbleLogo: "data:image/png;base64,dGVzdA==",
  }),
}));

import { downloadPdf } from "./pdfmakeAdapter";
import { ensurePdfFontsRegistered } from "../core/registerFonts";

describe("pdfmakeAdapter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDownload.mockResolvedValue(undefined);
    mockCreatePdf.mockReturnValue({ download: mockDownload });
  });

  it("registers fonts and downloads the named file", async () => {
    const fileName = await downloadPdf({ content: ["hello"] }, "Case-1.pdf");

    expect(ensurePdfFontsRegistered).toHaveBeenCalled();
    expect(mockCreatePdf).toHaveBeenCalledWith(
      expect.objectContaining({
        content: ["hello"],
        images: expect.objectContaining({ trimbleLogo: expect.any(String) }),
      })
    );
    expect(mockDownload).toHaveBeenCalledWith("Case-1.pdf");
    expect(fileName).toBe("Case-1.pdf");
  });

  it("rejects when file name is missing", async () => {
    await expect(downloadPdf({ content: [] }, "")).rejects.toThrow("PDF file name is required");
  });
});
