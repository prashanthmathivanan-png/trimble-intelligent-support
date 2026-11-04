import { useEffect, useRef } from "react";
import {
  ModusWcModal,
  ModusWcTypography,
  ModusWcButton,
} from "@trimble-oss/moduswebcomponents-react";
import "./BlockedProductModal.css";

const MODAL_ID = "blocked-product-modal";

const BlockedProductModal = ({ isOpen, onClose, status, message }) => {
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
      modalId={MODAL_ID}
      ref={modalRef}
      position="center"
      backdrop="static"
      showClose={false}
      ariaLabel="Case cannot be created"
      fullscreen={false}
      customClass="blocked-product-modal"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          onClose();
        }
      }}
    >
      <span slot="header">Case cannot be created!</span>
      <span slot="content">
        {message ? (
          <ModusWcTypography size="lg" weight="normal">
            {message}
          </ModusWcTypography>
        ) : (
          <>
            <ModusWcTypography size="lg" weight="normal">
              This product is reported {status}, so it is not repairable.
            </ModusWcTypography>
            <br />
            <ModusWcTypography size="lg" weight="normal">
              No case can be created, please email repair_services@Trimble.com
            </ModusWcTypography>
          </>
        )}
      </span>
      <div slot="footer">
        <ModusWcButton size="md" color="primary" ariaLabel="Okay" onClick={onClose}>
          Okay
        </ModusWcButton>
      </div>
    </ModusWcModal>
  );
};

export default BlockedProductModal;
