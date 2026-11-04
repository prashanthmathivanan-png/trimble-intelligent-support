import { useEffect, useRef } from "react";
import {
  ModusWcModal,
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import "./ConfirmationModal.css";

const MODAL_ID = "confirmation-modal";

const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  onCancel,
  title = "Confirm Action",
  description = "Are you sure you want to proceed?",
  confirmButtonText = "Confirm",
  cancelButtonText = "Cancel",
  confirmButtonColor = "danger",
  showCloseIcon = false,
}) => {
  const modalRef = useRef(null);
  useEffect(() => {
    if (!isOpen) return;

    const openModal = async () => {
      await customElements.whenDefined("modus-wc-modal");
      requestAnimationFrame(() => {
        modalRef.current?.querySelector("dialog")?.showModal?.();
      });
    };

    openModal();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <ModusWcModal
      ref={modalRef}
      modalId={MODAL_ID}
      position="center"
      backdrop="static"
      showClose={false}
      ariaLabel={title}
      fullscreen={false}
      customClass="confirmation-modal"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          onClose();
        }
      }}
    >
      <div slot="header" className="confirmation-modal-header">
        <span>{title}</span>
        {showCloseIcon && (
          <button
            type="button"
            className="confirmation-modal-close-button"
            aria-label="Close confirmation modal"
            onClick={onClose}
          >
            ×
          </button>
        )}
      </div>
      <span slot="content">
        <ModusWcTypography customClass="confirmation-modal-description" size="lg" weight="normal">
          {description}
        </ModusWcTypography>
      </span>
      <div slot="footer" className="confirmation-modal-footer">
        <ModusWcButton
          size="md"
          buttonStyle="outline"
          color="tertiary"
          ariaLabel={cancelButtonText}
          onClick={onCancel || onClose}
        >
          {cancelButtonText}
        </ModusWcButton>
        <ModusWcButton
          size="md"
          color={confirmButtonColor}
          ariaLabel={confirmButtonText}
          onClick={onConfirm}
        >
          {confirmButtonText}
        </ModusWcButton>
      </div>
    </ModusWcModal>
  );
};

export default ConfirmationModal;
