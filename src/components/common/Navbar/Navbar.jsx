import React, { useRef, useEffect, useState, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import FingerprintNavbar from "../../../assets/Fingerprint - Navbar.svg";
import "./Navbar.css";
import { getItemFromLocalStorage } from "../../../utils/LocalstorageUtil/localstorage-utils";
import { useNavigate } from "react-router-dom";
import { ModusWcNavbar } from "@trimble-oss/moduswebcomponents-react";
import { useNotifications } from "../../../providers/NotificationProvider";
import NotificationPopup from "./components/NotificationPopup/NotificationPopup";

const Navbar = () => {
  const navbarRef = useRef(null);
  const [userCard, setUserCard] = useState({});
  const [notificationsMenuOpen, setNotificationsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const {
    getBadgeText,
    getBadgeCount,
    getPopupData,
    markAllAsRead,
    isInitialized,
    setNotificationPopupOpen,
  } = useNotifications();

  // Standard visibility settings for navbar elements
  const visibility = {
    ai: false,
    apps: true,
    help: true,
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

      if (!isOpen && isInitialized) {
        try {
          await markAllAsRead();
        } catch (error) {
          // Silent error handling
        }
      }
    },
    [markAllAsRead, isInitialized, setNotificationPopupOpen],
  );

  const handlePopupClose = useCallback(async () => {
    setNotificationsMenuOpen(false);

    if (setNotificationPopupOpen) {
      setNotificationPopupOpen(false);
    }

    if (isInitialized) {
      try {
        await markAllAsRead();
      } catch (error) {
        // Silent error handling
      }
    }
  }, [markAllAsRead, isInitialized, setNotificationPopupOpen]);

  const badgeText = isInitialized && getBadgeText ? getBadgeText() : null;
  const badgeCount = isInitialized && getBadgeCount ? getBadgeCount() : 0;
  const popupData = isInitialized && getPopupData ? getPopupData() : [];

  useEffect(() => {
    // Extract user information from JWT token
    const idToken = getItemFromLocalStorage("idToken");
    if (idToken) {
      const tidIdTokenDecoded = jwtDecode(idToken);
      setUserCard({
        name: `${tidIdTokenDecoded.given_name} ${tidIdTokenDecoded.family_name}`,
        email: tidIdTokenDecoded.email,
        avatarSrc: tidIdTokenDecoded.picture,
        avatarAlt: tidIdTokenDecoded.given_name,
      });
    }
  }, []);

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
      >
        <span slot="start" className="navbar-title">
          Intelligent Support
        </span>
      </ModusWcNavbar>

      {badgeCount > 0 && <div className="notification-badge">{badgeText}</div>}

      {notificationsMenuOpen && (
        <NotificationPopup popupData={popupData} onClose={handlePopupClose} />
      )}
    </div>
  );
};

export default Navbar;
