import { useEffect, useRef } from "react";
import {
  ModusWcModal,
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import "./ErrorModal.css";

const MODAL_ID = "error-modal";

const ErrorModal = ({
  isOpen,
  onClose,
  title = "Something went wrong!",
  description = "An unexpected error occurred. Please try again.",
  primaryButtonText = "Okay",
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
      customClass="error-modal"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          onClose();
        }
      }}
    >
      <span slot="header">{title}</span>
      <span slot="content">
        <ModusWcTypography size="lg" weight="normal">
          {description}
        </ModusWcTypography>
      </span>
      <div slot="footer">
        <ModusWcButton
          size="md"
          color="primary"
          ariaLabel={primaryButtonText}
          onClick={onClose}
          className="draft-limit-got-it-button"
        >
          {primaryButtonText}
        </ModusWcButton>
      </div>
    </ModusWcModal>
  );
};

export default ErrorModal;
