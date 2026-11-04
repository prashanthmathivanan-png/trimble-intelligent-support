import Navbar from "../../components/common/Navbar/Navbar";
import HeroBanner from "./components/HeroBanner/HeroBanner";
import CasesTable from "./components/Dashboard/CasesTable";
import { useNotifications } from "../../providers/useNotifications";
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef, useCallback, useLayoutEffect } from "react";
import "./HomePage.css";
import Banner from "../../components/common/Banner/Banner";
import useBanner from "../../hooks/useBanner/useBanner";

const TABLE_OVERLAP = 100;

const HomePage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useNotifications();
  const [bannerOpacity, setBannerOpacity] = useState(1);
  const [tableScrollEnabled, setTableScrollEnabled] = useState(false);
  const [isAtFirstPage, setIsAtFirstPage] = useState(true);
  const [scrollThreshold, setScrollThreshold] = useState(202);
  const { bannersData, dismissBanner } = useBanner();
  const hasBanners = bannersData.length > 0;
  const homepageRef = useRef(null);

  const pageScrollRef = useRef(null);
  const tableContentRef = useRef(null);
  const bannerRef = useRef(null);
  const bannersWrapperRef = useRef(null);

  useEffect(() => {
    if (location.state?.messageAlert) {
      const { type, message } = location.state.messageAlert;
      addToast(type, message);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, addToast, navigate]);

  useEffect(() => {
    const measureBannerHeight = () => {
      if (bannerRef.current) {
        const bannerHeight = bannerRef.current.offsetHeight;
        const calculatedThreshold = bannerHeight - TABLE_OVERLAP;
        setScrollThreshold(calculatedThreshold);
      }
    };

    measureBannerHeight();

    window.addEventListener("resize", measureBannerHeight);
    return () => window.removeEventListener("resize", measureBannerHeight);
  }, [isAtFirstPage]);

  useLayoutEffect(() => {
    const el = homepageRef.current;
    const wrapper = bannersWrapperRef.current;
    if (!el || !wrapper || !hasBanners) {
      el?.style.setProperty("--homepage-banner-height", "0px");
      document.documentElement.style.setProperty("--homepage-banner-height", "0px");
      return;
    }

    const updateHeight = () => {
      const h = wrapper.offsetHeight;
      el.style.setProperty("--homepage-banner-height", `${h}px`);
      document.documentElement.style.setProperty("--homepage-banner-height", `${h}px`);
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(wrapper);

    return () => {
      observer.disconnect();
      document.documentElement.style.setProperty("--homepage-banner-height", "0px");
    };
  }, [hasBanners, bannersData.length]);

  const handlePageScroll = useCallback(() => {
    if (!isAtFirstPage) return;

    const container = pageScrollRef.current;
    if (!container) return;

    const scrollTop = container.scrollTop;

    const fadeDistance = 20;
    const opacity = Math.max(0, 1 - scrollTop / fadeDistance);
    setBannerOpacity(opacity);

    if (scrollTop >= scrollThreshold) {
      setTableScrollEnabled(true);
    } else {
      setTableScrollEnabled(false);
      if (tableContentRef.current) {
        tableContentRef.current.scrollTop = 0;
      }
    }
  }, [isAtFirstPage, scrollThreshold]);

  useEffect(() => {
    const container = pageScrollRef.current;
    if (!container) return;

    container.addEventListener("scroll", handlePageScroll, { passive: true });
    return () => container.removeEventListener("scroll", handlePageScroll);
  }, [handlePageScroll]);

  useEffect(() => {
    let rafId;
    let timeoutId;

    if (!isAtFirstPage) {
      setBannerOpacity(0);
      setTableScrollEnabled(true);
      if (pageScrollRef.current) {
        pageScrollRef.current.scrollTop = 0;
      }
    } else {
      setTableScrollEnabled(false);

      rafId = requestAnimationFrame(() => {
        if (pageScrollRef.current) {
          pageScrollRef.current.scrollTop = 0;
        }
        if (tableContentRef.current) {
          tableContentRef.current.scrollTop = 0;
        }
        timeoutId = setTimeout(() => {
          setBannerOpacity(1);
        }, 50);
      });
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isAtFirstPage]);

  return (
    <div
      ref={homepageRef}
      className={`homepage ${hasBanners ? "" : "homepage--banner-dismissed"}`.trim()}
    >
      {hasBanners && (
        <div className="homepage-banners-wrapper" ref={bannersWrapperRef}>
          {bannersData.map((banner) => (
            <Banner
              key={banner.id}
              variant={banner.variant}
              icon={banner.icon}
              description={banner.description}
              linkHref={banner.linkHref}
              onDismiss={() => dismissBanner(banner.id)}
              dismissible={banner.dismissible}
            />
          ))}
        </div>
      )}
      <Navbar />
      <div className="homepage-scroll-container" ref={pageScrollRef}>
        <div className="homepage-container" data-opacity-hero-banner={bannerOpacity}>
          {isAtFirstPage && (
            <div ref={bannerRef}>
              <HeroBanner
                style={{
                  opacity: bannerOpacity,
                  transform:
                    bannerOpacity < 1 ? `translateY(${(1 - bannerOpacity) * 100}px)` : "none",
                  pointerEvents: bannerOpacity === 0 ? "none" : "auto",
                }}
              />
            </div>
          )}

          <CasesTable
            tableScrollEnabled={tableScrollEnabled}
            tableContentRef={tableContentRef}
            onPageChange={setIsAtFirstPage}
          />
        </div>
      </div>
    </div>
  );
};

export default HomePage;
