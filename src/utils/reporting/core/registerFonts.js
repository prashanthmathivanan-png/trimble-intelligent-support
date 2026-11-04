import openSansNormalUrl from "../../../assets/fonts/OpenSans-Regular.ttf?url";
import openSansBoldUrl from "../../../assets/fonts/OpenSans-Bold.ttf?url";
import { arrayBufferToBase64 } from "./binaryUtils";

let fontsRegistered = false;
let registrationPromise = null;

const loadFontBase64 = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load PDF font from ${url}`);
  }
  const buffer = await response.arrayBuffer();
  return arrayBufferToBase64(buffer);
};

/**
 * Registers Open Sans with pdfmake once per session.
 * @param {typeof import("pdfmake/build/pdfmake")} pdfMake
 */
export const ensurePdfFontsRegistered = async (pdfMake) => {
  if (fontsRegistered) return;
  if (registrationPromise) return registrationPromise;

  registrationPromise = (async () => {
    const [openSansNormal, openSansBold] = await Promise.all([
      loadFontBase64(openSansNormalUrl),
      loadFontBase64(openSansBoldUrl),
    ]);

    pdfMake.addVirtualFileSystem({
      "OpenSans-Regular.ttf": openSansNormal,
      "OpenSans-Bold.ttf": openSansBold,
    });

    pdfMake.addFonts({
      OpenSans: {
        normal: "OpenSans-Regular.ttf",
        bold: "OpenSans-Bold.ttf",
        italics: "OpenSans-Regular.ttf",
        bolditalics: "OpenSans-Bold.ttf",
      },
    });

    fontsRegistered = true;
  })();

  try {
    await registrationPromise;
  } finally {
    registrationPromise = null;
  }
};
