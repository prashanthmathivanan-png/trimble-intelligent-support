/**
 * Gainsight PX tag bootstrap.
 * Loads the Aptrinsic SDK only when VITE_GAINSIGHT_PX_TAG is set.
 * Missing tags skip loading so the app runs without analytics.
 */

const GAINSIGHT_SDK_URL = "https://web-sdk.aptrinsic.com/api/aptrinsic.js";

const DEFAULT_SDK_CONFIG = {
  excludeUrls: ["*/authenticated*"],
  namedParamFilter: ["code", "state", "session_state", "identity_provider"],
  nameParamFilterType: "exclude",
  usesShadowDom: true,
};

/**
 * @param {string|undefined|null} tagKey
 * @returns {boolean}
 */
export const hasGainsightTag = (tagKey) => typeof tagKey === "string" && tagKey.trim().length > 0;

/**
 * Installs the Gainsight PX stub + remote script when a tag is configured.
 * Safe to call multiple times; subsequent calls are no-ops once the stub exists.
 *
 * @returns {boolean} True when the tag was injected (or already present)
 */
export const initGainsightPx = () => {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  const tagKey = import.meta.env.VITE_GAINSIGHT_PX_TAG?.trim();

  if (!hasGainsightTag(tagKey)) {
    return false;
  }

  if (typeof window.aptrinsic === "function" && window.aptrinsic.p === tagKey) {
    return true;
  }

  const i = "aptrinsic";
  window[i] =
    window[i] ||
    function (...args) {
      (window[i].q = window[i].q || []).push(args);
    };
  window[i].p = tagKey;
  window[i].c = DEFAULT_SDK_CONFIG;

  const existing = document.querySelector(`script[src^="${GAINSIGHT_SDK_URL}"]`);
  if (existing) {
    return true;
  }

  const script = document.createElement("script");
  script.async = true;
  script.src = `${GAINSIGHT_SDK_URL}?a=${encodeURIComponent(tagKey)}`;

  const firstScript = document.getElementsByTagName("script")[0];
  if (firstScript?.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }

  return true;
};
