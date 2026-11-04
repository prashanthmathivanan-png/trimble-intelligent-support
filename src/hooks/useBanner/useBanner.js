import { useState, useEffect, useCallback, useRef } from "react";
import {
  MAX_BANNERS_DISPLAYED,
  resolveBanner,
  BANNER_REFRESH_INTERVAL_MS,
  BANNER_REQUEST_FALLBACK_MIN_MS,
  BANNER_REQUEST_FALLBACK_JITTER_MS,
} from "../../enums/banner-presets";
import { getUserAccountId } from "../../utils/PermissionUtils/perm-utils";
import { BannersService } from "../../services/AccountManagementServices/bannersService";
import leaderElectionService from "../../services/LeaderElectionService/leaderElectionService";
import { isDismissed, markDismissed } from "../../utils/BannerStorage/banner-storage";

export { isDismissed, markDismissed };

const resolveRawBanners = (rawData) =>
  rawData
    .map((item) => resolveBanner(item))
    .filter((banner) => {
      if (!banner) return false;
      return !isDismissed(banner.id, banner.phase);
    })
    .slice(0, MAX_BANNERS_DISPLAYED);

const useBanner = () => {
  const [bannersData, setBannersData] = useState([]);
  const bannersDataRef = useRef([]);

  useEffect(() => {
    bannersDataRef.current = bannersData;
  }, [bannersData]);

  useEffect(() => {
    let cancelled = false;
    let receivedUpdate = false;
    let fallbackTimerId = null;

    const clearFallbackTimer = () => {
      if (!fallbackTimerId) return;
      window.clearTimeout(fallbackTimerId);
      fallbackTimerId = null;
    };

    const markReceivedUpdate = () => {
      receivedUpdate = true;
      clearFallbackTimer();
    };

    leaderElectionService.onMessage("BANNER_DISMISSED", ({ bannerId, phase }) => {
      if (!bannerId || !phase) return;

      markDismissed(bannerId, phase);
      if (!cancelled) {
        setBannersData((prev) =>
          prev.filter((banner) => !(banner.id === bannerId && banner.phase === phase))
        );
      }
    });

    leaderElectionService.onMessage("BANNERS_UPDATED", ({ banners }) => {
      markReceivedUpdate();
      if (!cancelled) setBannersData(resolveRawBanners(banners));
    });

    const fetchAndBroadcast = async ({ requireLeader = true } = {}) => {
      if (requireLeader && !leaderElectionService.getIsLeader()) return;

      try {
        const accountId = getUserAccountId();
        if (!accountId || cancelled) return;

        const data = await BannersService.fetchBanners(accountId);
        if (cancelled) return;

        markReceivedUpdate();
        setBannersData(resolveRawBanners(data));
        leaderElectionService.broadcast({ type: "BANNERS_UPDATED", banners: data });
      } catch {
        // Silent — no banner on failure
      }
    };

    const loadBanners = () => fetchAndBroadcast({ requireLeader: true });

    const requestBannersFromLeader = () => {
      leaderElectionService.broadcast({ type: "BANNERS_REQUEST" });
    };

    const scheduleFallbackFetch = () => {
      clearFallbackTimer();
      const delay =
        BANNER_REQUEST_FALLBACK_MIN_MS + Math.random() * BANNER_REQUEST_FALLBACK_JITTER_MS;
      fallbackTimerId = window.setTimeout(() => {
        fallbackTimerId = null;
        if (receivedUpdate || cancelled) return;
        fetchAndBroadcast({ requireLeader: false });
      }, delay);
    };

    leaderElectionService.onMessage("BANNERS_REQUEST", () => {
      if (leaderElectionService.getIsLeader()) {
        loadBanners();
      }
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;

      if (leaderElectionService.getIsLeader()) {
        loadBanners();
        return;
      }

      requestBannersFromLeader();
    };

    leaderElectionService.setOnBecomeLeader(loadBanners);

    if (leaderElectionService.getIsLeader()) {
      loadBanners();
    } else {
      requestBannersFromLeader();
      scheduleFallbackFetch();
    }

    const refreshIntervalId = window.setInterval(loadBanners, BANNER_REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      clearFallbackTimer();
      leaderElectionService.setOnBecomeLeader(null);
      window.clearInterval(refreshIntervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const dismissBanner = useCallback((bannerId) => {
    if (!bannerId) return;

    const banner = bannersDataRef.current.find((item) => item.id === bannerId);
    if (!banner) return;

    markDismissed(bannerId, banner.phase);
    setBannersData((prev) =>
      prev.filter((item) => !(item.id === bannerId && item.phase === banner.phase))
    );
    leaderElectionService.broadcast({
      type: "BANNER_DISMISSED",
      bannerId,
      phase: banner.phase,
    });
  }, []);

  return { bannersData, dismissBanner };
};

export default useBanner;
