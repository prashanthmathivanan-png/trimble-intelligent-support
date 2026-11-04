import { describe, it, expect } from "vitest";
import { buildDocumentFooter, buildLogoHeader, buildMasthead, getContentWidth } from "./letterhead";
import {
  COPYRIGHT_NOTICE,
  FOOTER_PROGRAM_NOTICE,
  LANDSCAPE_CONTENT_WIDTH,
  PORTRAIT_CONTENT_WIDTH,
} from "./policyConfig";

describe("reporting letterhead", () => {
  it("builds logo header when logo is available", () => {
    const header = buildLogoHeader({ includeLogo: true });
    expect(header.image).toBe("trimbleLogo");
    expect(header.width).toBe(110);
  });

  it("builds empty header when logo is unavailable", () => {
    const header = buildLogoHeader({ includeLogo: false });
    expect(header.text).toBe("");
    expect(header.image).toBeUndefined();
  });

  it("builds centered TIS footer with page numbers", () => {
    const footer = buildDocumentFooter(2, 5);
    expect(footer.stack[0].text).toBe(FOOTER_PROGRAM_NOTICE);
    expect(footer.stack[0].style).toBe("footerLegal");
    expect(footer.stack[1].text).toBe(COPYRIGHT_NOTICE);
    expect(footer.stack[2].text).toBe("Page 2 of 5");
  });

  it("uses orientation-aware divider widths", () => {
    expect(getContentWidth("portrait")).toBe(PORTRAIT_CONTENT_WIDTH);
    expect(getContentWidth("landscape")).toBe(LANDSCAPE_CONTENT_WIDTH);
  });

  it("builds title masthead without embedding the logo in content", () => {
    const masthead = buildMasthead({
      title: "Warranty Claim Case #CASE-1",
      pageOrientation: "portrait",
    });

    const serialized = JSON.stringify(masthead);
    expect(serialized).not.toContain("trimbleLogo");
    expect(serialized).toContain("Warranty Claim Case #CASE-1");
    expect(serialized).toContain(String(PORTRAIT_CONTENT_WIDTH));
  });
});
