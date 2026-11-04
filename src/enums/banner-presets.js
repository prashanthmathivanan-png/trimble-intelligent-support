const BANNER_PRESETS = {
  ScheduledMaintenance: {
    variant: "warning",
    icon: "alert",
  },

  NewRelease: {
    variant: "info",
    icon: "info",
  },

  DegradedPerformance: {
    variant: "error",
    icon: "warning",
    dismissible: false,
  },

  GeneralNotice: {
    variant: "neutral",
    icon: "info",
  },
};

export const MAX_BANNERS_DISPLAYED = 2;
export const BANNER_REFRESH_INTERVAL_MS = 2 * 60 * 1000;
export const BANNER_REQUEST_FALLBACK_MIN_MS = 3000;
export const BANNER_REQUEST_FALLBACK_JITTER_MS = 2000;

export const BANNER_PHASES = Object.freeze({
  DEFAULT: "default",
  PRE: "pre",
  ACTIVE: "active",
  POST: "post",
});

const getTime = (value) => (value ? new Date(value).getTime() : null);

export const getBannerPhase = (bannerItem, now = Date.now()) => {
  if (bannerItem?.type !== "ScheduledMaintenance") {
    return BANNER_PHASES.DEFAULT;
  }

  const startsAt = getTime(bannerItem.startsAt);
  const endsAt = getTime(bannerItem.endsAt);

  if (startsAt && now < startsAt) {
    return BANNER_PHASES.PRE;
  }

  if (startsAt && endsAt && now >= startsAt && now <= endsAt) {
    return BANNER_PHASES.ACTIVE;
  }

  if (endsAt && now > endsAt) {
    return BANNER_PHASES.POST;
  }

  return BANNER_PHASES.DEFAULT;
};

export const resolveBanner = (bannerItem) => {
  if (!bannerItem?.type) {
    return null;
  }

  const preset = BANNER_PRESETS[bannerItem.type];
  if (!preset) {
    return null;
  }

  const now = Date.now();
  const displayStartsAt = getTime(bannerItem.displayStartsAt);
  const displayEndsAt = getTime(bannerItem.displayEndsAt);

  if (displayStartsAt && now < displayStartsAt) {
    return null;
  }
  if (displayEndsAt && now > displayEndsAt) {
    return null;
  }

  const startsAt = getTime(bannerItem.startsAt);
  const endsAt = getTime(bannerItem.endsAt);
  const phase = getBannerPhase(bannerItem, now);

  if (phase === BANNER_PHASES.ACTIVE) {
    return null;
  }

  const details = bannerItem.details;
  let description = details?.description || "";

  if (startsAt && now < startsAt && details?.preDisplayText) {
    description = details.preDisplayText;
  } else if (endsAt && now > endsAt && details?.postDisplayText) {
    description = details.postDisplayText;
  }

  let variant = preset.variant;
  let icon = preset.icon;
  if (phase === BANNER_PHASES.POST) {
    variant = "success";
    icon = "check_circle";
  }

  return {
    id: bannerItem.id,
    phase,
    variant,
    icon,
    description: description || "",
    linkHref: details?.link || "",
    dismissible: preset.dismissible ?? true,
  };
};

export { BANNER_PRESETS };
