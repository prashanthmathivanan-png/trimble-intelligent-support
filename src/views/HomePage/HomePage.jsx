import Navbar from "../../components/common/Navbar/Navbar";
import HeroBanner from "./components/HeroBanner/HeroBanner";
import CasesTable from "./components/Dashboard/CasesTable";
import MiniAlert from "../../components/common/MiniAlert/MiniAlert";
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef, useCallback } from "react";
import "./HomePage.css";

const TABLE_OVERLAP = 100;

const HomePage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showAlert, setShowAlert] = useState(false);
  const [alertData, setAlertData] = useState(null);
  const [bannerOpacity, setBannerOpacity] = useState(1);
  const [tableScrollEnabled, setTableScrollEnabled] = useState(false);
  const [isAtFirstPage, setIsAtFirstPage] = useState(true);
  const [scrollThreshold, setScrollThreshold] = useState(202);

  const pageScrollRef = useRef(null);
  const tableContentRef = useRef(null);
  const bannerRef = useRef(null);

  useEffect(() => {
    if (location.state?.messageAlert) {
      setAlertData(location.state.messageAlert);
      setShowAlert(true);

      navigate(location.pathname, { replace: true, state: {} });

      const timer = setTimeout(() => {
        setShowAlert(false);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, []);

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
    <div>
      <Navbar />
      {showAlert && alertData && (
        <div className="mini-alert-homepage-container">
          <MiniAlert type={alertData.type} message={alertData.message} />
        </div>
      )}
      <div className="homepage-scroll-container" ref={pageScrollRef}>
        <div
          className="homepage-container"
          data-opacity-hero-banner={bannerOpacity}
        >
          {isAtFirstPage && (
            <div ref={bannerRef}>
              <HeroBanner
                style={{
                  opacity: bannerOpacity,
                  transform:
                    bannerOpacity < 1
                      ? `translateY(${(1 - bannerOpacity) * 100}px)`
                      : "none",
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
