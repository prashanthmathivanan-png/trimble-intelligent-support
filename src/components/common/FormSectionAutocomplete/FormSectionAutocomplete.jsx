import {
  ModusWcAutocomplete,
  ModusWcIcon,
} from "@trimble-oss/moduswebcomponents-react";
import "./FormSectionAutocomplete.css";
import { useState, useEffect, useRef } from "react";

// Utility to disable browser autocomplete
const disableBrowserAutocomplete = (element) => {
  const input = element?.querySelector("input");
  if (input) {
    input.setAttribute("autocomplete", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("autocapitalize", "off");
  }
};

const FormSectionAutocomplete = (props) => {
  const autocompleteRef = useRef(null);
  const [hasAutoOpened, setHasAutoOpened] = useState(false);

  const onItemSelected = (event) => {
    const autocompleteElement = autocompleteRef.current;
    if (!autocompleteElement) return;

    const selectedValue = event.detail?.value || event.value;
    const isPaginationButton =
      selectedValue === "__LOAD_PREV__" ||
      selectedValue === "__LOAD_NEXT__" ||
      selectedValue === "__LOAD_MORE__";

    // Update value only for regular selections
    if (!isPaginationButton) {
      autocompleteElement.value = selectedValue;
    }

    // Call the custom handler
    if (props.onItemSelect) {
      props.onItemSelect(event);
    }

    // Keep menu open for pagination buttons, close for regular selections
    if (isPaginationButton) {
      requestAnimationFrame(() => {
        autocompleteElement.openMenu();
      });
    }
  };

  const openDropdown = async () => {
    const autocompleteElement = autocompleteRef.current;
    if (autocompleteElement) {
      await autocompleteElement.openMenu();
    }
  };

  const closeDropdown = async () => {
    const autocompleteElement = autocompleteRef.current;
    if (autocompleteElement) {
      await autocompleteElement.closeMenu();
    }
  };

  const handleEnterClick = (event) => {
    if (event.key === "Enter" && props.onEnterClick) {
      props.onEnterClick();
    }
  };

  // Reset auto-open state when items change
  useEffect(() => {
    setHasAutoOpened(false);
  }, [props.items]);

  // Close menu when shouldCloseMenu is true
  useEffect(() => {
    if (props.shouldCloseMenu) {
      closeDropdown();
    }
  }, [props.shouldCloseMenu, props.items, props.value]);

  // Add custom classes to pagination buttons
  useEffect(() => {
    const autocompleteElement = autocompleteRef.current;
    if (!autocompleteElement) return;

    const addPaginationClasses = () => {
      const menuItems =
        autocompleteElement.querySelectorAll("modus-wc-menu-item");

      // First, remove all pagination classes to prevent stale classes
      menuItems.forEach((item) => {
        item.classList.remove(
          "load-more-item",
          "pagination-button",
          "pagination-prev",
          "pagination-next",
          "pagination-single",
        );
      });

      // Collect pagination buttons
      const paginationButtons = [];

      // Then, add the appropriate class to each pagination button
      menuItems.forEach((item) => {
        const button = item.querySelector("button");
        const labelDiv = button?.querySelector(
          ".modus-wc-menu-item-labels > div",
        );
        const textContent = labelDiv ? labelDiv.textContent.trim() : "";

        // Check for Previous button
        if (textContent === "← Previous") {
          item.classList.add("pagination-button", "pagination-prev");
          paginationButtons.push(item);
        }
        // Check for Next button
        else if (textContent === "Next →") {
          item.classList.add("pagination-button", "pagination-next");
          paginationButtons.push(item);
        }
        // Legacy Load Next Page support
        else if (
          textContent === "Load Next Page" ||
          textContent === "Loading..."
        ) {
          item.classList.add("load-more-item");
        }
      });

      // If only one pagination button exists, add 'pagination-single' class
      if (paginationButtons.length === 1) {
        paginationButtons[0].classList.add("pagination-single");
      }
    };

    // Small delay to ensure DOM is ready
    const timeoutId = setTimeout(addPaginationClasses, 100);

    // Cleanup timeout on unmount
    return () => clearTimeout(timeoutId);
  }, [props.items]);

  useEffect(() => {
    const autocompleteElement = autocompleteRef.current;
    if (!autocompleteElement) return;

    if (props.autoOpen && !hasAutoOpened) {
      setHasAutoOpened(true);
      openDropdown();
    }

    disableBrowserAutocomplete(autocompleteElement);
    autocompleteElement.addEventListener("itemSelect", onItemSelected);

    return () => {
      autocompleteElement.removeEventListener("itemSelect", onItemSelected);
    };
  }, [
    props.onInput,
    props.onItemSelect,
    props.name,
    props.autoOpen,
    hasAutoOpened,
  ]);

  return (
    <div
      className="form-section-autocomplete-wrapper"
      data-field-message-type={props.fieldMessage?.type}
    >
      <ModusWcAutocomplete
        ref={autocompleteRef}
        {...props}
        autocomplete="new-password"
        onKeyDown={handleEnterClick}
      >
        {props.isLoading ? (
          <modus-wc-loader
            aria-label="Loading spinner"
            color="accent"
            custom-class=""
            size="xs"
            variant="spinner"
            slot="icon"
          ></modus-wc-loader>
        ) : (
          <>
            {props.iconForDropdown && !props.disabled && (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                slot="icon"
                width="24"
                height="24"
                fill="currentColor"
                className="mi-connect mi-arrow-drop-down"
                viewBox="0 0 24 24"
                onClick={openDropdown}
              >
                <path d="m7 9.5 5 5 5-5z" />
              </svg>
            )}
            {props.iconForSearch && !props.disabled && (
              <ModusWcIcon
                slot="icon"
                name="search"
                size="xs"
                onClick={openDropdown}
              ></ModusWcIcon>
            )}
          </>
        )}
      </ModusWcAutocomplete>
    </div>
  );
};

export default FormSectionAutocomplete;
