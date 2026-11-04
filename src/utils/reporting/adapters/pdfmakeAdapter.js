import { ensureReportingImages } from "../core/assets";
import { ensurePdfFontsRegistered } from "../core/registerFonts";

/**
 * Registers fonts/images if needed, builds the PDF, and triggers a browser download.
 * pdfmake is loaded on demand so it stays out of the initial TicketView chunk.
 *
 * @param {object} docDefinition - pdfmake document definition
 * @param {string} fileName
 * @returns {Promise<string>} downloaded file name
 */
export const downloadPdf = async (docDefinition, fileName) => {
  if (!fileName) {
    throw new Error("PDF file name is required");
  }

  const pdfMakeModule = await import("pdfmake/build/pdfmake");
  const pdfMake = pdfMakeModule.default;

  await ensurePdfFontsRegistered(pdfMake);
  const images = {
    ...(docDefinition.images || {}),
    ...(await ensureReportingImages()),
  };

  const pdf = pdfMake.createPdf({
    ...docDefinition,
    images,
  });
  await pdf.download(fileName);
  return fileName;
};
