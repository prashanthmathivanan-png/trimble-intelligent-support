import { Typography } from "../../enums/typography";

/**
 * Utility to inject centralized typography enum specs into global CSS custom properties at runtime.
 */
export const injectTypographyTokens = () => {
  if (typeof document === "undefined") return;

  const root = document.documentElement;

  Object.entries(Typography).forEach(([key, token]) => {
    // Converts "FORM_LABELS" -> "--font-form-labels-*"
    const cssPrefix = `--font-${key.toLowerCase().replace(/_/g, "-")}`;

    root.style.setProperty(`${cssPrefix}-size`, token.size);
    root.style.setProperty(`${cssPrefix}-weight`, token.weight.toString());
    root.style.setProperty(`${cssPrefix}-line-height`, token.lineHeight);
  });
};
