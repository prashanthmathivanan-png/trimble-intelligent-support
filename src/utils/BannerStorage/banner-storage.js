const DISMISSED_KEY_PREFIX = "banner_dismissed_";

export const DEFAULT_BANNER_PHASE = "default";
export const DISMISS_DURATION_MS = 24 * 60 * 60 * 1000;

export const getDismissedKey = (bannerId, phase = DEFAULT_BANNER_PHASE) =>
  `${DISMISSED_KEY_PREFIX}${bannerId}_${phase}`;

export const isDismissed = (bannerId, phase = DEFAULT_BANNER_PHASE) => {
  if (!bannerId) return false;

  const dismissedKey = getDismissedKey(bannerId, phase);
  const dismissedAt = Number(localStorage.getItem(dismissedKey));

  if (!dismissedAt || !Number.isFinite(dismissedAt)) {
    localStorage.removeItem(dismissedKey);
    return false;
  }

  const stillDismissed = Date.now() - dismissedAt < DISMISS_DURATION_MS;

  if (!stillDismissed) {
    localStorage.removeItem(dismissedKey);
  }

  return stillDismissed;
};

export const markDismissed = (bannerId, phase = DEFAULT_BANNER_PHASE) => {
  if (!bannerId) return;
  localStorage.setItem(getDismissedKey(bannerId, phase), String(Date.now()));
};

export const clearDismissedBanners = () => {
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith(DISMISSED_KEY_PREFIX)) {
      localStorage.removeItem(key);
    }
  });
};
