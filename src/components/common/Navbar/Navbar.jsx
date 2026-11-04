import React, { useRef, useEffect, useState, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import FingerprintNavbar from "../../../assets/Fingerprint - Navbar.svg";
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
        avatarSrc: decoded.picture,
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
  const [userCard] = useState(buildUserCard);
  const [notificationsMenuOpen, setNotificationsMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();
  const {
    getBadgeText,
    getBadgeCount,
    getPopupData,
    changeFilter,
    updateLastSeenTime,
    isInitialized,
    setNotificationPopupOpen,
  } = useNotifications();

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
    <div className="navbar-wrapper">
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
                <div className="dropdown-user-avatar">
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
