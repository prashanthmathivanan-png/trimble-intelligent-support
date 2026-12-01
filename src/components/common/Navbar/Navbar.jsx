import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { jwtDecode } from "jwt-decode";
import FingerprintNavbar from "../../../assets/Fingerprint - Navbar.svg";
import demoUserPhoto from "../../../assets/demo-user-photo.png";
import demoCompanyLogo from "../../../assets/demo-trimble-globe-logo.png";
import "./Navbar.css";
import { getItem } from "../../../utils/StorageUtil/storage-utils";
import { useNavigate } from "react-router-dom";
import {
  ModusWcNavbar,
  ModusWcTypography,
  ModusWcIcon,
} from "@trimble-oss/moduswebcomponents-react";
import { useNotifications } from "../../../providers/useNotifications";
import NotificationPopup from "./components/NotificationPopup/NotificationPopup";
import faqPdfUrl from "../../../assets/documents/FAQ - Warranty Claims in Trimble Intelligent Support_06152026.pdf";
import { getInitials } from "../../../utils/StringUtils/stringUtils";
import { dashboardColumns } from "../../../views/HomePage/components/Dashboard/data/dashboardColumns";
import { useTablePreferences } from "../../../views/HomePage/components/Dashboard/hooks/useTablePreferences";
import { DASHBOARD_SCOPES } from "../../../views/HomePage/components/Dashboard/utils/dashboardScopeUtils";
import { useAccountDisplay } from "../../../hooks/useAccountDisplay/useAccountDisplay";

const FAQ_PDF_FILENAME = "FAQ - Warranty Claims in Trimble Intelligent Support_06152026.pdf";
const TRAINING_URL =
  import.meta.env.VITE_TRAINING_URL ||
  "https://learn.trimble.com/learn/courses/10187/trimble-inteligent-support-tis-training/lessons/63324/introduction?generated_by=64464&hash=c33087cb5492909f46a1375e2ae61499e917c009";
const FACTORY_WARRANTY_GUIDE_URL =
  import.meta.env.FACTORY_WARRANTY_GUIDE_URL ||
  "https://docs.google.com/document/d/1bp90700nm0GeQ-p0yosIYLZ1Rg0B7vnmUQaMmZLM6VM";

const buildUserCard = () => {
  try {
    const idToken = getItem("idToken");
    if (idToken) {
      const decoded = jwtDecode(idToken);
      const fullName = `${decoded.given_name} ${decoded.family_name}`;
      return {
        name: fullName,
        email: decoded.email,
        avatarSrc: decoded.picture || demoUserPhoto,
        avatarAlt: decoded.given_name,
        initials: getInitials(fullName),
      };
    }
  } catch {
    // Fall through to default
  }
  return {};
};

const Navbar = () => {
  const navbarRef = useRef(null);
  const wrapperRef = useRef(null);
  const [baseUserCard] = useState(buildUserCard);
  const [notificationsMenuOpen, setNotificationsMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();
  const tablePrefs = useTablePreferences(dashboardColumns);
  const { companyName, companyLogoUrl, companyFallbackLabel } = useAccountDisplay();
  const dashboardScope = tablePrefs.prefs.dashboardScope || DASHBOARD_SCOPES.ME;
  const {
    getBadgeText,
    getBadgeCount,
    getPopupData,
    changeFilter,
    updateLastSeenTime,
    isInitialized,
    setNotificationPopupOpen,
  } = useNotifications();

  const companyLabel = companyName || companyFallbackLabel;

  const userCard = useMemo(() => {
    if (dashboardScope === DASHBOARD_SCOPES.COMPANY) {
      return {
        ...baseUserCard,
        avatarSrc: companyLogoUrl || demoCompanyLogo,
        avatarAlt: companyLabel,
        initials: getInitials(companyLabel),
      };
    }
    return baseUserCard;
  }, [baseUserCard, companyLabel, companyLogoUrl, dashboardScope]);

  // Standard visibility settings for navbar elements
  const visibility = {
    ai: false,
    apps: false,
    help: false,
    mainMenu: true,
    notifications: true,
    search: false,
    searchInput: false,
    user: true,
  };

  const handleTrimbleLogoClick = () => {
    navigate("/home");
  };

  const handleSignOutClick = () => {
    navigate("/logout");
  };

  const handleNotificationsMenuOpenChange = useCallback(
    async (event) => {
      const isOpen = event.detail;
      setNotificationsMenuOpen(isOpen);

      if (setNotificationPopupOpen) {
        setNotificationPopupOpen(isOpen);
      }

      if (!isOpen && isInitialized && updateLastSeenTime) {
        try {
          await updateLastSeenTime();
        } catch {
          // Silent error handling
        }
      }
    },
    [setNotificationPopupOpen, isInitialized, updateLastSeenTime]
  );

  const handlePopupClose = useCallback(async () => {
    setNotificationsMenuOpen(false);

    if (setNotificationPopupOpen) {
      setNotificationPopupOpen(false);
    }
  }, [setNotificationPopupOpen]);

  const handleUserMenuOpenChange = useCallback((event) => {
    setUserMenuOpen(event.detail);
  }, []);

  const handleScopeSelect = useCallback(
    (scope) => {
      tablePrefs.setDashboardScope(scope);
      setUserMenuOpen(false);
    },
    [tablePrefs]
  );

  const handleTrainingClick = useCallback(() => {
    window.open(TRAINING_URL, "_blank", "noopener,noreferrer");
  }, []);

  const handleFactoryWarrantyGuideClick = useCallback(() => {
    window.open(FACTORY_WARRANTY_GUIDE_URL, "_blank", "noopener,noreferrer");
  }, []);

  const handleFAQClick = useCallback(async () => {
    const response = await fetch(faqPdfUrl);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = FAQ_PDF_FILENAME;
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  const badgeText = isInitialized && getBadgeText ? getBadgeText() : null;
  const badgeCount = isInitialized && getBadgeCount ? getBadgeCount() : 0;
  const popupData = isInitialized && getPopupData ? getPopupData() : [];

  useEffect(() => {
    if (!wrapperRef.current) return;
    wrapperRef.current.dataset.dashboardScope = dashboardScope;
  }, [dashboardScope]);

  useEffect(() => {
    const navbar = navbarRef.current;
    if (!navbar) return;
    const userButton = navbar.querySelector(".user-button");
    if (userButton) {
      userButton.dataset.dashboardScope = dashboardScope;
      userButton.dataset.hasCompanyLogo =
        companyLogoUrl || dashboardScope === DASHBOARD_SCOPES.COMPANY ? "true" : "false";
      userButton.classList.toggle("scope-company", dashboardScope === DASHBOARD_SCOPES.COMPANY);
    }
  }, [dashboardScope, companyLogoUrl, userCard]);

  // Close notification popup when tab becomes hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && notificationsMenuOpen) {
        handlePopupClose();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [notificationsMenuOpen, handlePopupClose]);

  return (
    <div className="navbar-wrapper" ref={wrapperRef}>
      <img
        src={FingerprintNavbar}
        alt="Fingerprint Pattern Background"
        className="navbar-bg"
        draggable="false"
      />
      <ModusWcNavbar
        ref={navbarRef}
        userCard={userCard}
        visibility={visibility}
        customClass="fixed-navbar"
        data-testid="modus-wc-navbar"
        onTrimbleLogoClick={handleTrimbleLogoClick}
        onSignOutClick={handleSignOutClick}
        onNotificationsMenuOpenChange={handleNotificationsMenuOpenChange}
        onUserMenuOpenChange={handleUserMenuOpenChange}
      >
        <span slot="start" className="navbar-title">
          Intelligent Support
        </span>
      </ModusWcNavbar>

      {badgeCount > 0 && <div className="notification-badge">{badgeText}</div>}

      {userMenuOpen && (
        <div className="user-dropdown-panel" role="menu">
          {userCard.name && (
            <div className="dropdown-user-header">
              {userCard.avatarSrc ? (
                <div
                  className={`dropdown-user-avatar${
                    dashboardScope === DASHBOARD_SCOPES.COMPANY ? " dropdown-user-avatar--company" : ""
                  }`}
                >
                  <img
                    src={userCard.avatarSrc}
                    alt={userCard.name}
                    className="dropdown-avatar-img"
                  />
                </div>
              ) : (
                <div className="dropdown-user-avatar initials">
                  <ModusWcTypography size="md" weight="semibold">
                    {getInitials(userCard.name)}
                  </ModusWcTypography>
                </div>
              )}
              <div className="dropdown-user-info">
                <ModusWcTypography className="dropdown-user-name">
                  {userCard.name}
                </ModusWcTypography>
                {userCard.email && (
                  <ModusWcTypography className="dropdown-user-email" title={userCard.email}>
                    {userCard.email}
                  </ModusWcTypography>
                )}
              </div>
            </div>
          )}
          <div className="dropdown-divider" />
          <div className="dropdown-scope-section" data-testid="navbar-scope-section">
            <ModusWcTypography className="dropdown-scope-label">Viewing</ModusWcTypography>
            <button
              type="button"
              className="dropdown-item dropdown-scope-item"
              role="menuitemradio"
              aria-checked={dashboardScope === DASHBOARD_SCOPES.ME}
              data-testid="navbar-scope-me"
              onClick={() => handleScopeSelect(DASHBOARD_SCOPES.ME)}
            >
              <ModusWcTypography>My cases</ModusWcTypography>
              <span
                className={`dropdown-scope-indicator ${
                  dashboardScope === DASHBOARD_SCOPES.ME ? "is-active" : ""
                }`.trim()}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className="dropdown-item dropdown-scope-item"
              role="menuitemradio"
              aria-checked={dashboardScope === DASHBOARD_SCOPES.COMPANY}
              data-testid="navbar-scope-company"
              onClick={() => handleScopeSelect(DASHBOARD_SCOPES.COMPANY)}
            >
              <ModusWcTypography>{companyLabel}</ModusWcTypography>
              <span
                className={`dropdown-scope-indicator ${
                  dashboardScope === DASHBOARD_SCOPES.COMPANY ? "is-active" : ""
                }`.trim()}
                aria-hidden="true"
              />
            </button>
          </div>
          <div className="dropdown-divider" />
          <button
            className="dropdown-item"
            role="menuitem"
            onClick={handleTrainingClick}
            data-label="Training"
          >
            <ModusWcTypography>Training</ModusWcTypography>
            <ModusWcIcon name="launch" size="18" />
          </button>
          <button
            className="dropdown-item"
            role="menuitem"
            onClick={handleFactoryWarrantyGuideClick}
            data-label="Factory Warranty Guide"
          >
            <ModusWcTypography>Factory Warranty Guide</ModusWcTypography>
            <ModusWcIcon name="launch" size="18" />
          </button>
          <button
            className="dropdown-item"
            role="menuitem"
            onClick={handleFAQClick}
            data-label="FAQ"
          >
            <ModusWcTypography>FAQ</ModusWcTypography>
            <ModusWcIcon name="launch" size="18" />
          </button>
          {/* TODO: Migrate this custom divider back to a Modus component when spacing can match UX requirements. */}
          <div className="dropdown-divider" />
          <button
            className="dropdown-item"
            role="menuitem"
            onClick={handleSignOutClick}
            data-label="Sign out"
          >
            <ModusWcTypography>Sign out</ModusWcTypography>
          </button>
        </div>
      )}

      {notificationsMenuOpen && (
        <NotificationPopup
          popupData={popupData}
          onClose={handlePopupClose}
          onFilterChange={changeFilter}
        />
      )}
    </div>
  );
};

export default Navbar;