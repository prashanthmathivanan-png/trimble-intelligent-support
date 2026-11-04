import { createMachine } from "xstate";
import { createCaseFormActions } from "./caseFormActions";

const SECTION_STATUS = {
  DISABLED: "disabled",
  ACTIVE: "active",
  INVALID: "invalid",
  VALID: "valid",
};

/**
 * Converts a camelCase section name to UPPER_SNAKE_CASE for event naming.
 * e.g. "productInformation" -> "PRODUCT_INFORMATION"
 */
const toEventPrefix = (sectionName) => sectionName.replace(/([A-Z])/g, "_$1").toUpperCase();

/**
 * Creates an XState machine for a case form, dynamically built from a sections array.
 * Preserves all behaviors from the original warrantyClaimMachine:
 * - Forward progression (section valid -> next section)
 * - Backward invalidation (cross-section INVALID events handled in later states)
 * - SUBMIT guard on last section (all sections must be valid)
 * - Modal management (global events)
 * - Draft ID management
 * - Section expansion tracking
 *
 * @param {string[]} sections - Ordered array of section names
 * @param {string} machineId - Machine identifier
 * @returns {Object} XState machine
 */
export const createCaseFormMachine = (
  sections,
  machineId = "caseForm",
  { claimType = "warranty" } = {}
) => {
  const formData = {};
  const sectionStatus = {};
  const expanded = {};

  sections.forEach((section, index) => {
    formData[section] = {};
    sectionStatus[section] = {
      isDisabled: index !== 0,
      isActive: index === 0,
      isInvalid: false,
      isValid: false,
      hasBeenEnabled: index === 0,
    };
    expanded[section] = index === 0;
  });

  const states = {};

  sections.forEach((section, index) => {
    const prefix = toEventPrefix(section);
    const isLast = index === sections.length - 1;
    const nextSection = isLast ? null : sections[index + 1];

    const on = {};

    // VALID event for this section
    if (isLast) {
      on[`${prefix}_VALID`] = {
        actions: ["markSectionValid", "updateSectionStatus"],
      };
    } else {
      if (index === 0) {
        on[`${prefix}_VALID`] = {
          actions: ["markSectionValid", "activateNextSection", "updateSectionData"],
          target: nextSection,
        };
      } else {
        on[`${prefix}_VALID`] = {
          actions: [
            "markSectionValid",
            "updateSectionData",
            "updateSectionStatus",
            "activateNextSection",
          ],
          target: nextSection,
        };
      }
    }

    // INVALID event for this section (only on last section's own state)
    if (isLast) {
      on[`${prefix}_INVALID`] = {
        target: section,
        actions: ["markSectionInvalid", "activateTargetSection", "updateSectionData"],
      };
    } else {
      on[`${prefix}_INVALID`] = {
        actions: ["markSectionInvalid", "updateSectionData"],
      };
    }

    // UPDATE event (internal)
    on["UPDATE"] = {
      internal: true,
      actions: "updateSectionData",
    };

    // Cross-section backward invalidation: handle INVALID events from all previous sections
    for (let j = 0; j < index; j++) {
      const prevSection = sections[j];
      const prevPrefix = toEventPrefix(prevSection);
      on[`${prevPrefix}_INVALID`] = {
        target: prevSection,
        actions: ["markSectionInvalid", "activateTargetSection", "updateSectionData"],
      };
    }

    // SUBMIT guard on the last section
    if (isLast) {
      on["SUBMIT"] = {
        target: "success",
        guard: (ctx) => {
          const status = ctx.context.sectionStatus;
          return sections.every((s) => status[s]?.isValid);
        },
      };
    }

    states[section] = { on };
  });

  states["success"] = { type: "final" };

  return createMachine(
    {
      id: machineId,
      initial: sections[0],
      context: {
        draftId: null,
        formData,
        claimType,
        errors: {},
        submissionError: null,
        expanded,
        ui: {
          activeModal: null,
          modalData: null,
        },
        sectionStatus,
      },
      on: {
        TOGGLE_SECTION_EXPANSION: { actions: "toggleSectionExpansion" },
        RESET_FLOW: { actions: "resetFlow" },
        OPEN_MODAL: { actions: "openModal" },
        CLOSE_MODAL: { actions: "closeModal" },
        SET_MODAL_LOADING: { actions: "setModalLoading" },
        SET_DRAFT_ID: { actions: "setDraftId" },
        TERMINATE: { target: ".success" },
        RESET_DOWNSTREAM_SECTIONS: { actions: "resetDownstreamSections" },
      },
      states,
    },
    {
      actions: createCaseFormActions(sections),
    }
  );
};

export { SECTION_STATUS };
