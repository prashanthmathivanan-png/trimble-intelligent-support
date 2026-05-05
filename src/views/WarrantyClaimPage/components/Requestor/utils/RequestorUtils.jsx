import TechnicianManagementService from "../../../../../services/WarrantyClaimServices/TechnicianManagementService/technicianManagementService";
import { isInternalUser } from "../../../../../utils/PermissionUtils/perm-utils";

/**
 * A utility function to update fields by ID
 * This allows for more precise updates and easier maintenance
 *
 * @param {Array} fields - The static field definitions
 * @param {Object} fieldUpdates - Object with field IDs as keys and update functions as values
 * @returns {Array} - Grid fields with applied updates
 */
export const updateFieldsById = (fields, fieldUpdates) => {
  // Create a deep copy of the fields array
  const updatedFields = JSON.parse(JSON.stringify(fields));

  // Apply updates to each field based on ID
  Object.entries(fieldUpdates).forEach(([fieldId, updateFn]) => {
    const fieldToUpdate = updatedFields.find((field) => field.id === fieldId);
    if (fieldToUpdate && typeof updateFn === "function") {
      // Apply the update function to the field
      updateFn(fieldToUpdate);
    }
  });

  return updatedFields;
};

/**
 * Helper function to reset all technician-related state
 * @param {Object} setters - State setter functions
 */
const resetTechnicianState = (setters) => {
  const {
    setTechnicianNameOptions,
    setTechnicianEmailOptions,
    setAllTechniciansData,
    setTechnicianNamePagination,
    setTechnicianEmailPagination,
  } = setters;

  setTechnicianNameOptions([]);
  setTechnicianEmailOptions([]);
  setAllTechniciansData([]);
  setTechnicianNamePagination({
    nextCursor: null,
    previousCursor: null,
    hasNextPage: false,
    hasPreviousPage: false,
    isLoadingMore: false,
  });
  setTechnicianEmailPagination({
    nextCursor: null,
    previousCursor: null,
    hasNextPage: false,
    hasPreviousPage: false,
    isLoadingMore: false,
  });
};

/**
 * Helper function to create Previous Page button
 * @param {boolean} isLoading - Whether pagination is currently loading
 * @returns {Object} - Previous button option object
 */
const createPrevPageButton = (isLoading = false) => ({
  value: "__LOAD_PREV__",
  label: "← Previous",
  visibleInMenu: true,
  isPaginationButton: true,
  isPrevButton: true,
  disabled: isLoading,
});

/**
 * Helper function to create Next Page button
 * @param {boolean} isLoading - Whether pagination is currently loading
 * @returns {Object} - Next button option object
 */
const createNextPageButton = (isLoading = false) => ({
  value: "__LOAD_NEXT__",
  label: "Next →",
  visibleInMenu: true,
  isPaginationButton: true,
  isNextButton: true,
  disabled: isLoading,
});

/**
 * Deduplicates technicians by a specified key (name or email)
 * @param {Array} technicians - Array of technician objects
 * @param {string} key - Key to deduplicate by ('name' or 'email')
 * @returns {Array} - Deduplicated array of technicians
 */
const deduplicateTechnicians = (technicians, key) => {
  const uniqueMap = new Map();
  technicians.forEach((tech) => {
    if (!uniqueMap.has(tech[key])) {
      uniqueMap.set(tech[key], tech);
    }
  });
  return Array.from(uniqueMap.values());
};

/**
 * Groups technicians by a specified key
 * @param {Array} technicians - Array of technician objects
 * @param {string} key - Key to group by ('name' or 'email')
 * @returns {Map} - Map of key to array of technicians
 */
const groupTechniciansByKey = (technicians, key) => {
  const groupedMap = new Map();
  technicians.forEach((tech) => {
    if (!groupedMap.has(tech[key])) {
      groupedMap.set(tech[key], []);
    }
    groupedMap.get(tech[key]).push(tech);
  });
  return groupedMap;
};

/**
 * Formats technician data for autocomplete options
 * @param {Array} technicians - Array of technician objects
 * @param {string} valueKey - Key to use as option value
 * @param {string} labelKey - Key to use as option label
 * @returns {Array} - Formatted options array
 */
const formatTechnicianOptions = (technicians, valueKey, labelKey) => {
  return technicians.map((tech) => ({
    value: tech[valueKey],
    label: tech[labelKey],
    name: tech.name,
    email: tech.email,
    phone: tech.phone,
    certificationLevel: tech.certificationLevel,
    visibleInMenu: true,
  }));
};

/**
 * Creates a complete requestor form configuration with all handlers and state management
 *
 * @param {Object} componentState - Component state variables
 * @param {Object} stateSetters - Component state setter functions
 * @param {Function} send - XState send function for state machine updates
 * @param {Array} staticFields - The static field definitions
 * @param {Object} validationHelpers - Optional validation helpers from useFieldValidationState
 * @returns {Object} - All necessary handlers and configured fields
 */

export const useRequestorForm = (
  componentState,
  stateSetters,
  send,
  staticFields,
  validationHelpers,
) => {
  const {
    formValues,
    contactOptions,
    technicianNameOptions,
    technicianEmailOptions,
    allTechniciansData,
    isDistributionPartnerModalOpen,
    isContactModalOpen,
    productModelName,
    distributionPartnerAccountId,
    machineState,
    loadingStates,
    technicianNamePagination,
    technicianEmailPagination,
  } = componentState;

  const {
    setFormValues,
    setContactOptions,
    setTechnicianNameOptions,
    setTechnicianEmailOptions,
    setAllTechniciansData,
    setIsDistributionPartnerModalOpen,
    setIsContactModalOpen,
    setProductModelName,
    setDistributionPartnerAccountId,
    setLoadingStates,
    setTechnicianNamePagination,
    setTechnicianEmailPagination,
  } = stateSetters;

  const {
    setFieldValid,
    setFieldInvalid,
    resetValidation,
    setFieldError,
    setFieldInfo,
    setFieldSuccess,
    setFieldWarning,
    clearFieldError,
    clearFieldMessage,
    getFieldMessage,
  } = validationHelpers || {};

  // Create a generic input handler to keep the approach consistent with form-utils
  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  // Individual handlers for specific field types if needed
  const handleDistributionPartnerInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({
      ...prev,
      distributionPartner: newValue,
      distributionPartnerInfo: "",
      contact: "",
      contactInfo: "",
      technicianName: "",
      technicianEmail: "",
    }));

    // Clear the distribution partner account ID when input changes
    setDistributionPartnerAccountId("");

    if (clearFieldMessage) {
      clearFieldMessage("distributionPartner");
      clearFieldMessage("distributionPartnerInfo");
      clearFieldMessage("contact");
      clearFieldMessage("contactInfo");
      clearFieldMessage("technicianName");
      clearFieldMessage("technicianEmail");
    }
  };

  const handleContactInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({
      ...prev,
      contact: newValue,
      contactInfo: "",
    }));

    if (clearFieldMessage) {
      clearFieldMessage("contact");
    }
  };

  const handleTechnicianNameInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({
      ...prev,
      technicianName: newValue,
      technicianEmail: "",
    }));

    if (clearFieldMessage) {
      clearFieldMessage("technicianName");
      clearFieldMessage("technicianEmail");
      if (newValue.trim()) {
        setFieldInfo("technicianName", "Please press Enter to search");
      }
    }

    if (newValue.trim() === "") {
      resetTechnicianState(stateSetters);
    } else {
      setTechnicianNameOptions([]);
      setTechnicianEmailOptions([]);
    }
  };

  const handleTechnicianEmailInput = (event) => {
    const newValue = event.target.value;
    setFormValues((prev) => ({
      ...prev,
      technicianEmail: newValue,
      technicianName: "",
    }));

    if (clearFieldMessage) {
      clearFieldMessage("technicianEmail");
      clearFieldMessage("technicianName");
      if (newValue.trim()) {
        setFieldInfo("technicianEmail", "Please press Enter to search");
      }
    }

    if (newValue.trim() === "") {
      resetTechnicianState(stateSetters);
    } else {
      setTechnicianNameOptions([]);
      setTechnicianEmailOptions([]);
    }
  };

  const handleOpenDistributionPartnerModal = () => {
    if (!formValues.distributionPartner) return;
    setIsDistributionPartnerModalOpen(true);
  };

  const handleCloseDistributionPartnerModal = (searchInputValue) => {
    setFormValues((prev) => ({
      ...prev,
      distributionPartner: searchInputValue || "",
      distributionPartnerInfo: "",
      contact: "",
      contactInfo: "",
      technicianName: "",
      technicianEmail: "",
    }));
    // Clear the distribution partner account ID when modal is closed without selection
    setDistributionPartnerAccountId("");
    setIsDistributionPartnerModalOpen(false);
  };

  const formatDistributionPartnerInfo = (info) => {
    const address = info.primaryAddress;
    const addressParts = [
      address.street,
      address.city,
      address.state,
      address.postalCode,
      address.country,
    ].filter(Boolean);
    const formattedInfoString = addressParts.join("\n");
    return formattedInfoString;
  };

  const handleDistributionPartnerSelect = (selected) => {
    setFormValues((prev) => ({
      ...prev,
      distributionPartner: selected.name,
      distributionPartnerInfo: formatDistributionPartnerInfo(selected.data),
      contact: "",
      contactInfo: "",
      technicianName: "",
      technicianEmail: "",
    }));

    if (selected.data?.fchPartyId) {
      setDistributionPartnerAccountId(selected.data.fchPartyId);
    }

    setIsDistributionPartnerModalOpen(false);
  };

  const handleOpenContactModal = () => {
    if (!formValues.contact) return;
    if (isInternalUser() && !distributionPartnerAccountId) {
      const errorMessage =
        "Please select a Distribution Partner before searching for contacts.";
      if (setFieldError) {
        setFieldError("contact", errorMessage);
      }
      return;
    }
    setIsContactModalOpen(true);
  };

  const handleCloseContactModal = (searchInputValue) => {
    setFormValues((prev) => ({
      ...prev,
      contact: searchInputValue || "",
      contactInfo: "",
    }));
    setIsContactModalOpen(false);
  };

  const formatContactInfo = (contact) => {
    const infoLines = [];
    if (contact.email) infoLines.push(contact.email);
    if (contact.phone) infoLines.push(contact.phone);
    return infoLines.join("\n");
  };

  const handleContactSelect = (selected) => {
    setFormValues((prev) => ({
      ...prev,
      contact: selected.fullName,
      contactInfo: formatContactInfo(selected),
    }));
    setIsContactModalOpen(false);
  };

  const searchTechniciansByName = async (
    loadMore = false,
    direction = "next",
  ) => {
    const nameFilter = formValues.technicianName?.trim();

    const partNumber =
      machineState?.context?.formData?.productInformation?.partNumber;

    if (!partNumber && !productModelName) {
      const errorMessage =
        "Part number required. Complete Product Information section first.";
      if (setFieldError) {
        setFieldError("technicianName", errorMessage);
      }
      return;
    }

    if (isInternalUser() && !distributionPartnerAccountId) {
      const errorMessage =
        "Please select a Distribution Partner before searching for technicians.";
      if (setFieldError) {
        setFieldError("technicianName", errorMessage);
      }
      return;
    }

    try {
      if (loadMore) {
        setTechnicianNamePagination((prev) => ({
          ...prev,
          isLoadingMore: true,
        }));
        // Show loading state on pagination buttons
        setTechnicianNameOptions((prev) => {
          const withoutPagination = prev.filter(
            (item) =>
              item.value !== "__LOAD_PREV__" &&
              item.value !== "__LOAD_NEXT__" &&
              item.value !== "__LOAD_MORE__",
          );
          return withoutPagination;
        });
      } else {
        setLoadingStates((prev) => ({ ...prev, technicianName: true }));
        setTechnicianNamePagination({
          nextCursor: null,
          previousCursor: null,
          hasNextPage: false,
          hasPreviousPage: false,
          isLoadingMore: false,
        });
      }

      if (clearFieldError) {
        clearFieldError("technicianName");
      }

      let cursorToUse = "";
      if (loadMore) {
        cursorToUse =
          direction === "prev"
            ? technicianNamePagination.previousCursor || ""
            : technicianNamePagination.nextCursor || "";
      }

      const response = await TechnicianManagementService.getTechniciansByName({
        nameFilter: nameFilter,
        partNumber: productModelName ? undefined : partNumber,
        productModelName: productModelName || undefined,
        accountId: distributionPartnerAccountId || undefined,
        cursor: cursorToUse,
        direction: loadMore ? direction : undefined,
        limit: 25,
      });

      if (response.productModelName) {
        setProductModelName(response.productModelName);
      }

      const sortedNameResults = response.data.sort((a, b) =>
        a.name.localeCompare(b.name),
      );

      // Store all technicians data (including duplicates) - accumulate for selection handler
      if (loadMore) {
        setAllTechniciansData((prev) => [...prev, ...sortedNameResults]);
      } else {
        setAllTechniciansData(sortedNameResults);
      }

      // Deduplicate by name - show only unique names from current page
      const deduplicatedResults = deduplicateTechnicians(
        sortedNameResults,
        "name",
      );
      const formattedNameResults = formatTechnicianOptions(
        deduplicatedResults,
        "name",
        "name",
      );

      // Update pagination state with cursors
      setTechnicianNamePagination({
        nextCursor: response.pagination.nextCursor || null,
        previousCursor: response.pagination.previousCursor || null,
        hasNextPage: response.pagination.hasNextPage,
        hasPreviousPage: response.pagination.hasPreviousPage,
        isLoadingMore: false,
      });

      // For Load Next/Prev: Replace options with current page results (don't merge)
      if (loadMore) {
        const optionsWithPagination = [...formattedNameResults];

        // Add pagination buttons at the end if needed
        if (
          response.pagination.hasPreviousPage ||
          response.pagination.hasNextPage
        ) {
          if (response.pagination.hasPreviousPage) {
            optionsWithPagination.push(createPrevPageButton());
          }
          if (response.pagination.hasNextPage) {
            optionsWithPagination.push(createNextPageButton());
          }
        }

        setTechnicianNameOptions(optionsWithPagination);
      } else {
        // Check if we have exactly one result and if it's a 1:1 mapping
        if (
          formattedNameResults.length === 1 &&
          sortedNameResults.length === 1
        ) {
          // Only one unique name with one email - auto-fill both fields
          const tech = sortedNameResults[0];
          setFormValues((prev) => ({
            ...prev,
            technicianName: tech.name,
            technicianEmail: tech.email,
          }));
          setTechnicianNameOptions([]);
          setTechnicianNamePagination({
            nextCursor: null,
            previousCursor: null,
            hasNextPage: false,
            hasPreviousPage: false,
            isLoadingMore: false,
          });
          if (setFieldValid) {
            setFieldValid("technicianName");
            setFieldValid("technicianEmail");
          }
          return; // Early return for auto-fill case
        }

        // Show options (either multiple unique names or one name with multiple emails)
        if (formattedNameResults.length > 0) {
          const optionsWithPagination = [...formattedNameResults];

          // Add pagination buttons at the end if needed
          if (
            response.pagination.hasPreviousPage ||
            response.pagination.hasNextPage
          ) {
            if (response.pagination.hasPreviousPage) {
              optionsWithPagination.push(createPrevPageButton());
            }
            if (response.pagination.hasNextPage) {
              optionsWithPagination.push(createNextPageButton());
            }
          }

          setTechnicianNameOptions(optionsWithPagination);
        } else {
          setTechnicianNameOptions([]);
          if (setFieldWarning) {
            setFieldWarning(
              "technicianName",
              "No technicians found matching your search",
            );
          }
        }
      }
    } catch (error) {
      console.error("Failed to fetch technicians by name:", error);
      const errorMessage = error.message || "Failed to fetch technicians";

      if (setFieldError) {
        setFieldError("technicianName", errorMessage);
      }

      if (!loadMore) {
        setTechnicianNameOptions([]);
      }
      setTechnicianNamePagination((prev) => ({
        ...prev,
        isLoadingMore: false,
      }));
    } finally {
      if (!loadMore) {
        setLoadingStates((prev) => ({ ...prev, technicianName: false }));
      } else {
        // Ensure loading state is cleared even if there's an error
        setTechnicianNamePagination((prev) => ({
          ...prev,
          isLoadingMore: false,
        }));
      }
    }
  };

  const searchTechniciansByEmail = async (
    loadMore = false,
    direction = "next",
  ) => {
    const emailFilter = formValues.technicianEmail?.trim();

    const partNumber =
      machineState?.context?.formData?.productInformation?.partNumber;

    if (!partNumber && !productModelName) {
      const errorMessage =
        "Part number required. Complete Product Information section first.";
      if (setFieldError) {
        setFieldError("technicianEmail", errorMessage);
      }
      return;
    }

    if (isInternalUser() && !distributionPartnerAccountId) {
      const errorMessage =
        "Please select a Distribution Partner before searching for technicians.";
      if (setFieldError) {
        setFieldError("technicianEmail", errorMessage);
      }
      return;
    }

    try {
      if (loadMore) {
        setTechnicianEmailPagination((prev) => ({
          ...prev,
          isLoadingMore: true,
        }));
        // Show loading state on pagination buttons
        setTechnicianEmailOptions((prev) => {
          const withoutPagination = prev.filter(
            (item) =>
              item.value !== "__LOAD_PREV__" &&
              item.value !== "__LOAD_NEXT__" &&
              item.value !== "__LOAD_MORE__",
          );
          return withoutPagination;
        });
      } else {
        setLoadingStates((prev) => ({ ...prev, technicianEmail: true }));
        setTechnicianEmailPagination({
          nextCursor: null,
          previousCursor: null,
          hasNextPage: false,
          hasPreviousPage: false,
          isLoadingMore: false,
        });
      }

      if (clearFieldError) {
        clearFieldError("technicianEmail");
      }

      // Determine cursor to use based on direction
      let cursorToUse = "";
      if (loadMore) {
        cursorToUse =
          direction === "prev"
            ? technicianEmailPagination.previousCursor || ""
            : technicianEmailPagination.nextCursor || "";
      }

      const response = await TechnicianManagementService.getTechniciansByEmail({
        emailFilter: emailFilter,
        partNumber: productModelName ? undefined : partNumber,
        productModelName: productModelName || undefined,
        accountId: distributionPartnerAccountId || undefined,
        cursor: cursorToUse,
        direction: loadMore ? direction : undefined,
        limit: 25,
      });

      if (response.productModelName) {
        setProductModelName(response.productModelName);
      }

      const sortedEmailResults = response.data.sort((a, b) =>
        a.email.localeCompare(b.email),
      );

      // Store all technicians data (including potential duplicates by email) - accumulate for selection handler
      if (loadMore) {
        setAllTechniciansData((prev) => [...prev, ...sortedEmailResults]);
      } else {
        setAllTechniciansData(sortedEmailResults);
      }

      // Deduplicate by email - show only unique emails from current page
      const deduplicatedResults = deduplicateTechnicians(
        sortedEmailResults,
        "email",
      );
      const formattedEmailResults = formatTechnicianOptions(
        deduplicatedResults,
        "email",
        "email",
      );

      // Update pagination state with cursors
      setTechnicianEmailPagination({
        nextCursor: response.pagination.nextCursor || null,
        previousCursor: response.pagination.previousCursor || null,
        hasNextPage: response.pagination.hasNextPage,
        hasPreviousPage: response.pagination.hasPreviousPage,
        isLoadingMore: false,
      });

      // For Load Next/Prev: Replace options with current page results (don't merge)
      if (loadMore) {
        const optionsWithPagination = [...formattedEmailResults];

        // Add pagination buttons at the end if needed
        if (
          response.pagination.hasPreviousPage ||
          response.pagination.hasNextPage
        ) {
          if (response.pagination.hasPreviousPage) {
            optionsWithPagination.push(createPrevPageButton());
          }
          if (response.pagination.hasNextPage) {
            optionsWithPagination.push(createNextPageButton());
          }
        }

        setTechnicianEmailOptions(optionsWithPagination);
      } else {
        // Check if we have exactly one result and if it's a 1:1 mapping
        if (
          formattedEmailResults.length === 1 &&
          sortedEmailResults.length === 1
        ) {
          // Only one unique email with one name - auto-fill both fields
          const tech = sortedEmailResults[0];
          setFormValues((prev) => ({
            ...prev,
            technicianName: tech.name,
            technicianEmail: tech.email,
          }));
          setTechnicianEmailOptions([]);
          setTechnicianEmailPagination({
            nextCursor: null,
            previousCursor: null,
            hasNextPage: false,
            hasPreviousPage: false,
            isLoadingMore: false,
          });
          if (setFieldValid) {
            setFieldValid("technicianName");
            setFieldValid("technicianEmail");
          }
          return; // Early return for auto-fill case
        }

        // Show options (either multiple unique emails or one email with multiple names)
        if (formattedEmailResults.length > 0) {
          const optionsWithPagination = [...formattedEmailResults];

          // Add pagination buttons at the end if needed
          if (
            response.pagination.hasPreviousPage ||
            response.pagination.hasNextPage
          ) {
            if (response.pagination.hasPreviousPage) {
              optionsWithPagination.push(createPrevPageButton());
            }
            if (response.pagination.hasNextPage) {
              optionsWithPagination.push(createNextPageButton());
            }
          }

          setTechnicianEmailOptions(optionsWithPagination);
        } else {
          setTechnicianEmailOptions([]);
          if (setFieldWarning) {
            setFieldWarning(
              "technicianEmail",
              "No technicians found matching your search",
            );
          }
        }
      }
    } catch (error) {
      console.error("Failed to fetch technicians by email:", error);
      const errorMessage = error.message || "Failed to fetch technicians";

      if (setFieldError) {
        setFieldError("technicianEmail", errorMessage);
      }

      if (!loadMore) {
        setTechnicianEmailOptions([]);
      }
      setTechnicianEmailPagination((prev) => ({
        ...prev,
        isLoadingMore: false,
      }));
    } finally {
      if (!loadMore) {
        setLoadingStates((prev) => ({ ...prev, technicianEmail: false }));
      } else {
        // Ensure loading state is cleared even if there's an error
        setTechnicianEmailPagination((prev) => ({
          ...prev,
          isLoadingMore: false,
        }));
      }
    }
  };

  // Handle selection from technician name autocomplete
  const handleTechnicianSelect = (e) => {
    const selectedValue = e?.detail?.value;

    // Handle pagination button clicks
    if (selectedValue === "__LOAD_PREV__") {
      e.preventDefault();
      searchTechniciansByName(true, "prev");
      return;
    }

    if (selectedValue === "__LOAD_NEXT__") {
      e.preventDefault();
      searchTechniciansByName(true, "next");
      return;
    }

    // Legacy support for old __LOAD_MORE__ value
    if (selectedValue === "__LOAD_MORE__") {
      e.preventDefault();
      searchTechniciansByName(true, "next");
      return;
    }

    const selectedTech = technicianNameOptions.find(
      (t) => t.value === selectedValue,
    );

    if (selectedTech) {
      const selectedName = selectedTech.label;

      // Check if email is already filled (coming from email selection flow)
      const isFromEmailSelection =
        formValues.technicianEmail && !formValues.technicianName;

      if (isFromEmailSelection) {
        // Email already selected, just fill the name and complete
        setFormValues((prev) => ({
          ...prev,
          technicianName: selectedName,
        }));

        const autocompleteElement = e.target;
        if (autocompleteElement) {
          autocompleteElement.value = selectedName;
        }

        // Clear field messages
        if (clearFieldMessage) {
          clearFieldMessage("technicianName");
          clearFieldMessage("technicianEmail");
        }

        // Set fields as valid
        if (setFieldValid) {
          setFieldValid("technicianName");
          setFieldValid("technicianEmail");
        }

        // Clear options after selection
        setTechnicianNameOptions([]);
        setTechnicianEmailOptions([]);
        setAllTechniciansData([]);
      } else {
        // Name selected first - find all technicians with the same name
        const techsWithSameName = allTechniciansData.filter(
          (tech) => tech.name === selectedName,
        );

        // Get unique emails for this name
        const uniqueEmails = new Set(
          techsWithSameName.map((tech) => tech.email),
        );

        // Check if there's only one unique email for this name (1:1 mapping)
        if (uniqueEmails.size === 1) {
          // Auto-fill both fields - perfect 1:1 mapping
          const tech = techsWithSameName[0];
          setFormValues((prev) => ({
            ...prev,
            technicianName: selectedName,
            technicianEmail: tech.email,
          }));

          const autocompleteElement = e.target;
          if (autocompleteElement) {
            autocompleteElement.value = selectedName;
          }

          // Clear field messages
          if (clearFieldMessage) {
            clearFieldMessage("technicianName");
            clearFieldMessage("technicianEmail");
          }

          // Set fields as valid
          if (setFieldValid) {
            setFieldValid("technicianName");
            setFieldValid("technicianEmail");
          }

          // Clear all options and data
          setTechnicianNameOptions([]);
          setTechnicianEmailOptions([]);
          setAllTechniciansData([]);
        } else {
          // Multiple emails for this name (1:many) - show email dropdown
          setFormValues((prev) => ({
            ...prev,
            technicianName: selectedName,
            technicianEmail: "", // Clear email, user will select from dropdown
          }));

          const autocompleteElement = e.target;
          if (autocompleteElement) {
            autocompleteElement.value = selectedName;
          }

          // Clear field messages
          if (clearFieldMessage) {
            clearFieldMessage("technicianName");
            clearFieldMessage("technicianEmail");
          }

          // Clear name options
          setTechnicianNameOptions([]);

          // Deduplicate emails before showing options
          const uniqueTechs = deduplicateTechnicians(
            techsWithSameName,
            "email",
          );
          const emailOptions = formatTechnicianOptions(
            uniqueTechs,
            "email",
            "email",
          );
          setTechnicianEmailOptions(emailOptions);

          // Set info message to prompt user to select email
          if (setFieldInfo) {
            setFieldInfo("technicianEmail", `Select email for ${selectedName}`);
          }
        }
      }
    }
  };

  // Handle selection from technician email autocomplete
  const handleTechnicianEmailSelect = (e) => {
    const selectedValue = e?.detail?.value;

    // Handle pagination button clicks
    if (selectedValue === "__LOAD_PREV__") {
      e.preventDefault();
      searchTechniciansByEmail(true, "prev");
      return;
    }

    if (selectedValue === "__LOAD_NEXT__") {
      e.preventDefault();
      searchTechniciansByEmail(true, "next");
      return;
    }

    // Legacy support for old __LOAD_MORE__ value
    if (selectedValue === "__LOAD_MORE__") {
      e.preventDefault();
      searchTechniciansByEmail(true, "next");
      return;
    }

    const selectedTech = technicianEmailOptions.find(
      (t) => t.value === selectedValue,
    );

    if (selectedTech) {
      const selectedEmail = selectedTech.label;

      // Find all technicians with the same email from allTechniciansData
      const techsWithSameEmail = allTechniciansData.filter(
        (tech) => tech.email === selectedEmail,
      );

      // Get unique names for this email
      const uniqueNames = new Set(techsWithSameEmail.map((tech) => tech.name));

      // If multiple UNIQUE names for the same email, populate name dropdown
      if (uniqueNames.size > 1) {
        // Update form value with selected email
        setFormValues((prev) => ({
          ...prev,
          technicianName: "", // Clear name, user will select from dropdown
          technicianEmail: selectedEmail,
        }));

        const autocompleteElement = e.target;
        if (autocompleteElement) {
          autocompleteElement.value = selectedEmail;
        }

        // Clear field messages
        if (clearFieldMessage) {
          clearFieldMessage("technicianName");
          clearFieldMessage("technicianEmail");
        }

        // Clear email options
        setTechnicianEmailOptions([]);

        // Deduplicate names before showing options
        const uniqueTechs = deduplicateTechnicians(techsWithSameEmail, "name");
        const nameOptions = formatTechnicianOptions(
          uniqueTechs,
          "name",
          "name",
        );
        setTechnicianNameOptions(nameOptions);

        // Set info message to prompt user to select name
        if (setFieldInfo) {
          setFieldInfo("technicianName", `Select name for ${selectedEmail}`);
        }
      } else {
        // Single name for this email (1:1 mapping) - auto-fill both fields
        const tech = techsWithSameEmail[0];
        setFormValues((prev) => ({
          ...prev,
          technicianName: tech.name,
          technicianEmail: selectedEmail,
        }));

        const autocompleteElement = e.target;
        if (autocompleteElement) {
          autocompleteElement.value = selectedEmail;
        }

        // Clear field messages
        if (clearFieldMessage) {
          clearFieldMessage("technicianName");
          clearFieldMessage("technicianEmail");
        }

        // Set fields as valid
        if (setFieldValid) {
          setFieldValid("technicianName");
          setFieldValid("technicianEmail");
        }

        // Clear options after selection
        setTechnicianNameOptions([]);
        setTechnicianEmailOptions([]);
        setAllTechniciansData([]);
      }
    }
  };

  const fieldUpdates = {
    distributionPartner: (field) => {
      field.onInput = handleDistributionPartnerInput;
      field.disabled = !isInternalUser();
      field.onEnterClick = isInternalUser()
        ? handleOpenDistributionPartnerModal
        : undefined;
      field.onIconClick = isInternalUser()
        ? handleOpenDistributionPartnerModal
        : undefined;
      field.iconForSearch =
        isInternalUser() && formValues.distributionPartner ? true : false;
    },
    contact: (field) => {
      field.onInput = handleContactInput;
      field.onEnterClick = handleOpenContactModal;
      field.onIconClick = handleOpenContactModal;
      field.iconForSearch = formValues.contact ? true : false;
    },
    technicianName: (field) => {
      field.onInput = handleTechnicianNameInput;
      field.onEnterClick = searchTechniciansByName;
      field.onItemSelect = handleTechnicianSelect;
      field.items = technicianNameOptions;
      field.isLoading = loadingStates.technicianName;
      // Auto-open when there are name options (from email selection) or after search
      field.autoOpen =
        technicianNameOptions.length > 0 && !loadingStates.technicianName;
      // Close menu only if there's an error/warning (not info), or no items and not loading
      const nameFieldMessage =
        getFieldMessage && getFieldMessage("technicianName");
      const shouldCloseForMessage =
        nameFieldMessage?.text &&
        (nameFieldMessage.type === "error" ||
          nameFieldMessage.type === "warning");
      field.shouldCloseMenu =
        shouldCloseForMessage ||
        (technicianNameOptions.length === 0 && !loadingStates.technicianName);
      field.iconForSearch = formValues.technicianName ? true : false;
    },
    technicianEmail: (field) => {
      field.onInput = handleTechnicianEmailInput;
      field.onEnterClick = searchTechniciansByEmail;
      field.onItemSelect = handleTechnicianEmailSelect;
      field.items = technicianEmailOptions;
      field.isLoading = loadingStates.technicianEmail;
      // Auto-open when there are email options (from name selection) or after search
      field.autoOpen =
        technicianEmailOptions.length > 0 && !loadingStates.technicianEmail;
      // Close menu only if there's an error/warning (not info), or no items and not loading
      const emailFieldMessage =
        getFieldMessage && getFieldMessage("technicianEmail");
      const shouldCloseForMessage =
        emailFieldMessage?.text &&
        (emailFieldMessage.type === "error" ||
          emailFieldMessage.type === "warning");
      field.shouldCloseMenu =
        shouldCloseForMessage ||
        (technicianEmailOptions.length === 0 && !loadingStates.technicianEmail);
      field.iconForSearch = formValues.technicianEmail ? true : false;
    },
  };

  const fields = updateFieldsById(staticFields, fieldUpdates);

  return {
    handlers: {
      // Individual handlers for direct access
      handleDistributionPartnerInput,
      handleContactInput,
      handleTechnicianNameInput,
      handleTechnicianEmailInput,

      // Distribution Partner Modal handlers
      handleOpenDistributionPartnerModal,
      handleCloseDistributionPartnerModal,
      handleDistributionPartnerSelect,

      // Contact Modal handlers
      handleOpenContactModal,
      handleCloseContactModal,
      handleContactSelect,

      // Technician search handlers
      searchTechniciansByName,
      searchTechniciansByEmail,

      // Modal state
      isDistributionPartnerModalOpen,
      isContactModalOpen,

      // Pagination state
      technicianNamePagination,
      technicianEmailPagination,

      // Generic handler for form-utils pattern
      handleInputChange,
    },
    fields,
  };
};
