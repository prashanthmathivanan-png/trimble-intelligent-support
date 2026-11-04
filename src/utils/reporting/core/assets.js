import trimbleLogoUrl from "../../../assets/reportassets/trimble-logo.png?url";
import { arrayBufferToBase64 } from "./binaryUtils";

let logoDataUrl = null;
let logoLoadPromise = null;

/**
 * Loads Trimble logo once as a data URL for pdfmake images.
 * @returns {Promise<{ trimbleLogo: string }>}
 */
export const ensureReportingImages = async () => {
  if (logoDataUrl) {
    return { trimbleLogo: logoDataUrl };
  }
  if (logoLoadPromise) return logoLoadPromise;

  logoLoadPromise = (async () => {
    const response = await fetch(trimbleLogoUrl);
    if (!response.ok) {
      throw new Error("Failed to load Trimble logo for PDF export");
    }
    const buffer = await response.arrayBuffer();
    logoDataUrl = `data:image/png;base64,${arrayBufferToBase64(buffer)}`;
    return { trimbleLogo: logoDataUrl };
  })();

  try {
    return await logoLoadPromise;
  } finally {
    logoLoadPromise = null;
  }
};
