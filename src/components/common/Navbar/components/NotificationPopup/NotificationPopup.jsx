import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ModusWcIcon,
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import NotificationsService from "../../../../../services/NotificationsService/notificationsService";
import "./NotificationPopup.css";

const filterOptions = [
  { key: "all", label: "All tickets" },
  { key: "requestedByMe", label: "Requested by me" },
];

const NotificationPopup = ({ popupData, onClose }) => {
  const navigate = useNavigate();
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState(
    NotificationsService.getNotificationFilter(),
  );

  const handleCaseClick = (caseNumber) => {
    navigate("/ticket-view", {
      state: { caseId: caseNumber },
    });
    onClose();
  };

  const handleFilterChange = (filterKey) => {
    setSelectedFilter(filterKey);
    NotificationsService.setNotificationFilter(filterKey);
    setIsFilterDropdownOpen(false);
  };

  const getSelectedFilterLabel = () => {
    const option = filterOptions.find((opt) => opt.key === selectedFilter);
    return option ? option.label : "Requested by me";
  };

  return (
    <div className="notification-popup-overlay" onClick={onClose}>
      <div
        className="notification-popup-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="notification-popup-header">
          <ModusWcTypography size="2xl" weight="normal">
            Notifications
          </ModusWcTypography>
          <div className="notification-filter-container">
            <ModusWcButton
              size="xs"
              color="tertiary"
              customClass="notification-filter-button"
              onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
            >
              {getSelectedFilterLabel()}
              <ModusWcIcon
                name={isFilterDropdownOpen ? "expand_less" : "expand_more"}
                size="xs"
              />
            </ModusWcButton>

            {isFilterDropdownOpen && (
              <>
                <div
                  className="notification-filter-overlay"
                  onClick={() => setIsFilterDropdownOpen(false)}
                />
                <div className="notification-filter-dropdown">
                  <div className="notification-filter-dropdown-content">
                    {filterOptions.map(({ key, label }) => (
                      <div
                        key={key}
                        className="notification-filter-option"
                        onClick={() => handleFilterChange(key)}
                      >
                        {selectedFilter === key ? (
                          <ModusWcIcon name="check" size="xs" color="primary" />
                        ) : (
                          <div className="notification-filter-option-icon-placeholder" />
                        )}
                        <div className="notification-filter-option-content">
                          <ModusWcTypography size="md" weight="normal">
                            {label}
                          </ModusWcTypography>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="notification-popup-content">
          {popupData.length === 0 ? (
            <div className="notification-popup-empty">
              <ModusWcTypography size="md" weight="light">
                No new notifications
              </ModusWcTypography>
            </div>
          ) : (
            <div className="notification-popup-list">
              {popupData.filter((item) => item.isNew).length > 0 && (
                <>
                  <div className="notification-section-header">
                    <ModusWcTypography size="md" weight="normal">
                      New
                    </ModusWcTypography>
                  </div>
                  {popupData
                    .filter((item) => item.isNew)
                    .map((item) => (
                      <div
                        key={item.caseNumber}
                        className="notification-item"
                        onClick={() => handleCaseClick(item.caseNumber)}
                      >
                        <div className="notification-item-content">
                          <ModusWcIcon name="info" size="xs" color="primary" />
                          <ModusWcTypography size="md" weight="normal">
                            New activity on Ticket #{item.caseNumber}
                          </ModusWcTypography>
                        </div>
                      </div>
                    ))}
                </>
              )}

              {popupData.filter((item) => !item.isNew).length > 0 && (
                <>
                  <div className="notification-section-header">
                    <ModusWcTypography size="md" weight="normal">
                      Older Notifications
                    </ModusWcTypography>
                  </div>
                  {popupData
                    .filter((item) => !item.isNew)
                    .map((item) => (
                      <div
                        key={item.caseNumber}
                        className="notification-item"
                        onClick={() => handleCaseClick(item.caseNumber)}
                      >
                        <div className="notification-item-content">
                          <ModusWcIcon name="info" size="xs" color="primary" />
                          <ModusWcTypography size="md" weight="normal">
                            Activity on Ticket #{item.caseNumber}
                          </ModusWcTypography>
                        </div>
                      </div>
                    ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationPopup;
