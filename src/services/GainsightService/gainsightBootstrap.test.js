import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { initGainsightPx, hasGainsightTag } from "./gainsightBootstrap";

describe("gainsightBootstrap", () => {
  const originalEnv = import.meta.env.VITE_GAINSIGHT_PX_TAG;

  beforeEach(() => {
    vi.unstubAllEnvs();
    delete window.aptrinsic;
    document.querySelectorAll('script[src*="aptrinsic"]').forEach((node) => node.remove());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    if (originalEnv === undefined) {
      vi.stubEnv("VITE_GAINSIGHT_PX_TAG", "");
    } else {
      vi.stubEnv("VITE_GAINSIGHT_PX_TAG", originalEnv);
    }
    delete window.aptrinsic;
    document.querySelectorAll('script[src*="aptrinsic"]').forEach((node) => node.remove());
  });

  describe("hasGainsightTag", () => {
    it("should accept any non-empty tag string", () => {
      expect(hasGainsightTag("AP-CKA7AKFC89CZ-2-2")).toBe(true);
      expect(hasGainsightTag("any-future-format")).toBe(true);
    });

    it("should reject empty values", () => {
      expect(hasGainsightTag("")).toBe(false);
      expect(hasGainsightTag("   ")).toBe(false);
      expect(hasGainsightTag(null)).toBe(false);
      expect(hasGainsightTag(undefined)).toBe(false);
    });
  });

  describe("initGainsightPx", () => {
    it("should skip loading when the env tag is missing", () => {
      vi.stubEnv("VITE_GAINSIGHT_PX_TAG", "");

      expect(initGainsightPx()).toBe(false);
      expect(window.aptrinsic).toBeUndefined();
      expect(document.querySelector('script[src*="aptrinsic"]')).toBeNull();
    });

    it("should inject the stub and script when any non-empty tag is set", () => {
      vi.stubEnv("VITE_GAINSIGHT_PX_TAG", "AP-CKA7AKFC89CZ-2-2");

      expect(initGainsightPx()).toBe(true);
      expect(typeof window.aptrinsic).toBe("function");
      expect(window.aptrinsic.p).toBe("AP-CKA7AKFC89CZ-2-2");
      expect(window.aptrinsic.c).toEqual(
        expect.objectContaining({
          excludeUrls: ["*/authenticated*"],
          usesShadowDom: true,
        })
      );

      const script = document.querySelector('script[src*="aptrinsic"]');
      expect(script).not.toBeNull();
      expect(script.src).toContain("AP-CKA7AKFC89CZ-2-2");
    });

    it("should not insert a duplicate script on repeated calls", () => {
      vi.stubEnv("VITE_GAINSIGHT_PX_TAG", "AP-CKA7AKFC89CZ-2-2");

      expect(initGainsightPx()).toBe(true);
      expect(initGainsightPx()).toBe(true);

      expect(document.querySelectorAll('script[src*="aptrinsic"]')).toHaveLength(1);
    });
  });
});
