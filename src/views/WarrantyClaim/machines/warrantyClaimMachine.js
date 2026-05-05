import { createMachine, assign } from "xstate";

// Section status constants
const SECTION_STATUS = {
  DISABLED: "disabled", // Section is not yet accessible
  ACTIVE: "active", // Section is currently being worked on
  INVALID: "invalid", // Section has validation errors
  VALID: "valid", // Section is valid and complete
};

// Order of sections for navigation logic
const SECTIONS = [
  "productInformation",
  "problemDescription",
  "requestor",
  "expenses",
];

export const warrantyClaimMachine = createMachine(
  {
    /** @xstate-layout N4IgpgJg5mDOIC5QHcCGAndqB2AXAngMIA2qAlgLYB0ADugPYQCuAxrgJLYBm96FquMvWwBiAMoBRACoB9AGoBBADLsAIgG0ADAF1EoGvVhlBwvSHyIAjJssBmKgBYAnLYAcrgKy2bHp5Y8ANCAAHoi2AOzhVK6WAEzOtgBsieG2lg52AL6ZQWiYOAQk5NR0jKwc3Lz8JqKSsuwAcooqGjpmBkY1ZqEITh5UafEuyanpdkEWCHGaTlTxbp7e-n4e2bkYWHhEpJS0DMxsnDx8AkKiAKoACqoKUhJaukggHcZn3YgujomuqeEemol0h4YhNEDF7E4XE4HCkZrFYjE1iA8ptCjsSgwAEbEMAUVRwFjoMg0GriaTyZRqB7tQyvUxPSaWOyxKiaVxpZmA6FeII9azuaIpSwpDyxYUONxIlEFbbFPb0bG4-GwQnE0l1GSNZpUtpPF5dJ58tmuQXhYV-MWJCWuUFTNkOVnspm2WJchxeKUbGVFXalRV4glEklnERXG53al62kG0A9dmaVkuM0OFMeSyuWK2lws4FpcIwxJ9GLhbI5EDYRhwMzSrY+ig0zpvQ2IDJUfyJeYjNIZWy28KuxxQzQzF2uRIzT35Wvo+UHCrHapN-TRpchMGzdudlLd8bmKw2ewJdxeHwrSeo2W+rE4gMqoMx54r+mxxDhSGOWJOEai8VJW3Olk2Q5F03Q9MsazROVYFYFg4HgKNG2fNcEBhF0qHCGJrFSBxwmHQI9wQNJNAdM1-EsJxNDfQEUlLTIgA */
    id: "warrantyClaim",
    initial: "productInformation",
    context: {
      draftId: null,
      formData: {
        productInformation: {},
        problemDescription: {},
        requestor: {},
        expenses: {},
      },
      claimType: "warranty",
      errors: {},
      submissionError: null,
      // Track expanded state for each section
      expanded: {
        productInformation: true,
        problemDescription: false,
        requestor: false,
        expenses: false,
      },
      // UI state for split-view modals
      ui: {
        activeModal: null, // null | 'contact' | 'distributionPartner' | 'parts' | etc.
        modalData: null, // Data to pass to the modal
      },
      sectionStatus: {
        productInformation: {
          isDisabled: false,
          isActive: true,
          isInvalid: false,
          isValid: false,
        },
        problemDescription: {
          isDisabled: true,
          isActive: false,
          isInvalid: false,
          isValid: false,
        },
        requestor: {
          isDisabled: true,
          isActive: false,
          isInvalid: false,
          isValid: false,
        },
        expenses: {
          isDisabled: true,
          isActive: false,
          isInvalid: false,
          isValid: false,
        },
      },
    },

    on: {
      // Global event that can be triggered from any state
      TOGGLE_SECTION_EXPANSION: {
        actions: "toggleSectionExpansion",
      },
      RESET_FLOW: {
        actions: "resetFlow",
      },
      // Modal management events
      OPEN_MODAL: {
        actions: "openModal",
      },
      CLOSE_MODAL: {
        actions: "closeModal",
      },
      SET_MODAL_LOADING: {
        actions: "setModalLoading",
      },
      SET_DRAFT_ID: {
        actions: "setDraftId",
      },
      TERMINATE: {
        target: ".success",
      },
      RESET_DOWNSTREAM_SECTIONS: {
        actions: "resetDownstreamSections",
      },
    },

    states: {
      // Follow the naming convention for events (Eg: SECTION_NAME_VALID for sectionName)
      productInformation: {
        on: {
          PRODUCT_INFORMATION_VALID: {
            actions: [
              "markSectionValid",
              "activateNextSection",
              "updateSectionData",
            ],
            target: "problemDescription",
          },
          PRODUCT_INFORMATION_INVALID: {
            actions: ["markSectionInvalid", "updateSectionData"],
          },
          UPDATE: {
            internal: true,
            actions: "updateSectionData",
          },
        },
      },

      problemDescription: {
        on: {
          PROBLEM_DESCRIPTION_VALID: {
            actions: [
              "markSectionValid",
              "updateSectionData",
              "updateSectionStatus",
              "activateNextSection",
            ],
            target: "requestor",
          },
          PROBLEM_DESCRIPTION_INVALID: {
            actions: ["markSectionInvalid", "updateSectionData"],
          },
          UPDATE: {
            internal: true,
            actions: "updateSectionData",
          },
          PRODUCT_INFORMATION_INVALID: {
            target: "productInformation",
            actions: [
              "markSectionInvalid",
              "activateTargetSection",
              "updateSectionData",
            ],
          },
        },
      },

      requestor: {
        on: {
          REQUESTOR_VALID: {
            actions: [
              "markSectionValid",
              "updateSectionStatus",
              "activateNextSection",
            ],
            target: "expenses",
          },
          REQUESTOR_INVALID: {
            actions: ["markSectionInvalid", "updateSectionData"],
          },
          UPDATE: {
            internal: true,
            actions: "updateSectionData",
          },
          PRODUCT_INFORMATION_INVALID: {
            target: "productInformation",
            actions: [
              "markSectionInvalid",
              "activateTargetSection",
              "updateSectionData",
            ],
          },
          PROBLEM_DESCRIPTION_INVALID: {
            target: "problemDescription",
            actions: [
              "markSectionInvalid",
              "activateTargetSection",
              "updateSectionData",
            ],
          },
        },
      },

      expenses: {
        on: {
          EXPENSES_VALID: {
            actions: ["markSectionValid", "updateSectionStatus"],
            // Don't transition to success - stay in expenses state
            // User should still be able to edit and open modals
          },
          EXPENSES_INVALID: {
            actions: ["markSectionInvalid"],
          },
          UPDATE: {
            internal: true,
            actions: "updateSectionData",
          },
          SUBMIT: {
            target: "success",
            // Only transition if all sections are valid
            guard: (ctx) => {
              const status = ctx.context.sectionStatus;
              return (
                status.productInformation?.isValid &&
                status.problemDescription?.isValid &&
                status.requestor?.isValid &&
                status.expenses?.isValid
              );
            },
          },
          PRODUCT_INFORMATION_INVALID: {
            target: "productInformation",
            actions: [
              "markSectionInvalid",
              "activateTargetSection",
              "updateSectionData",
            ],
          },
          PROBLEM_DESCRIPTION_INVALID: {
            target: "problemDescription",
            actions: [
              "markSectionInvalid",
              "activateTargetSection",
              "updateSectionData",
            ],
          },
          REQUESTOR_INVALID: {
            target: "requestor",
            actions: [
              "markSectionInvalid",
              "activateTargetSection",
              "updateSectionData",
            ],
          },
          EXPENSES_INVALID: {
            target: "expenses",
            actions: [
              "markSectionInvalid",
              "activateTargetSection",
              "updateSectionData",
            ],
          },
        },
      },

      success: {
        type: "final",
      },
    },
  },
  {
    actions: {
      updateSectionStatus: assign({
        sectionStatus: (ctx) => {
          const event = ctx.event;
          const currentState = event.state?.value;
          if (!currentState) return ctx.context.sectionStatus;

          return Object.keys(ctx.sectionStatus).reduce(
            (acc, section) => {
              if (section === currentState) {
                // This is the active section
                acc[section] = {
                  ...ctx.context.sectionStatus[section],
                  isActive: true,
                  isDisabled: false,
                };
              } else {
                // Other sections keep their validity status but are not active
                acc[section] = {
                  ...ctx.context.sectionStatus[section],
                  isActive: false,
                };
              }
              return acc;
            },
            { ...ctx.context.sectionStatus },
          );
        },
      }),

      updateSectionData: assign({
        formData: (ctx) => {
          const event = ctx.event;
          return {
            ...ctx.context.formData,
            [event.section]: {
              ...ctx.context.formData[event.section],
              ...event.data,
            },
          };
        },
      }),

      markSectionValid: assign({
        sectionStatus: (ctx) => {
          const event = ctx.event;
          let section;
          if (event.section) {
            section = event.section;
          }
          return {
            ...ctx.context.sectionStatus,
            [section]: {
              ...ctx.context.sectionStatus[section],
              isInvalid: false,
              isValid: true,
              isActive: false,
            },
          };
        },
      }),

      markSectionInvalid: assign((ctx) => {
        const event = ctx.event;
        const section = event.section;
        const sectionStatus = { ...ctx.context.sectionStatus };
        const expanded = { ...ctx.context.expanded };

        // Mark the current section as invalid
        sectionStatus[section] = {
          ...sectionStatus[section],
          isInvalid: true,
          isValid: false,
        };

        // Expand the invalid section
        expanded[section] = true;

        // Disable all upcoming sections
        const currentIndex = SECTIONS.indexOf(section);
        if (currentIndex >= 0) {
          for (let i = currentIndex + 1; i < SECTIONS.length; i++) {
            const upcomingSection = SECTIONS[i];
            sectionStatus[upcomingSection] = {
              ...sectionStatus[upcomingSection],
              isDisabled: true,
              isActive: false,
              isValid: false,
              isInvalid: false,
            };
          }
        }

        return {
          ...ctx.context,
          sectionStatus,
          expanded,
        };
      }),

      activateNextSection: assign((ctx) => {
        const event = ctx.event;
        const currentSection = event.section;
        const currentIndex = SECTIONS.indexOf(currentSection);

        if (currentIndex < 0 || currentIndex >= SECTIONS.length - 1) {
          return ctx.context;
        }

        const nextSection = SECTIONS[currentIndex + 1];

        return {
          ...ctx.context,
          // Update section status
          sectionStatus: {
            ...ctx.context.sectionStatus,
            [nextSection]: {
              ...ctx.context.sectionStatus[nextSection],
              isDisabled: false,
              isActive: true,
            },
            [currentSection]: {
              ...ctx.context.sectionStatus[currentSection],
              isActive: false,
            },
          },
          // Update expanded state - collapse current section, expand next section
          expanded: {
            ...ctx.context.expanded,
            [nextSection]: true,
          },
        };
      }),

      activateTargetSection: assign((ctx) => {
        const event = ctx.event;
        const targetSection = event.section;
        const sectionStatusResult = { ...ctx.context.sectionStatus };
        const expandedResult = { ...ctx.context.expanded };

        // Deactivate all sections and collapse all sections
        Object.keys(sectionStatusResult).forEach((section) => {
          sectionStatusResult[section] = {
            ...sectionStatusResult[section],
            isActive: false,
          };
          expandedResult[section] = false;
        });

        // Activate and expand the target section
        sectionStatusResult[targetSection] = {
          ...sectionStatusResult[targetSection],
          isActive: true,
          isDisabled: false,
        };
        expandedResult[targetSection] = true;

        return {
          ...ctx.context,
          sectionStatus: sectionStatusResult,
          expanded: expandedResult,
        };
      }),

      setSubmissionError: assign({
        submissionError: (_, event) => event.data,
      }),

      toggleSectionExpansion: assign({
        expanded: (ctx) => {
          const event = ctx.event;
          if (!event.section || typeof event.section !== "string") {
            return ctx.context.expanded || {};
          }

          const currentExpanded = ctx.context.expanded || {
            productInformation: false,
            problemDescription: false,
            expenses: false,
            requestor: false,
          };

          return {
            ...currentExpanded,
            [event.section]: !currentExpanded[event.section],
          };
        },
      }),

      disableFollowingSections: assign({
        sectionStatus: (ctx) => {
          const event = ctx.event;
          const currentSection = event.section || event._event.origin;
          const currentIndex = SECTIONS.indexOf(currentSection);

          if (currentIndex < 0) return ctx.context.sectionStatus;

          const result = { ...ctx.context.sectionStatus };

          // Disable all sections after the current one
          for (let i = currentIndex + 1; i < SECTIONS.length; i++) {
            result[SECTIONS[i]] = {
              ...result[SECTIONS[i]],
              isDisabled: true,
              isActive: false,
              isValid: false,
              isInvalid: false,
            };
          }

          return result;
        },
      }),

      resetFlow: assign({
        formData: {
          productInformation: {},
          problemDescription: {},
          requestor: {},
          expenses: {},
        },
        sectionStatus: {
          productInformation: {
            isDisabled: false,
            isActive: true,
            isInvalid: false,
            isValid: false,
          },
          problemDescription: {
            isDisabled: true,
            isActive: false,
            isInvalid: false,
            isValid: false,
          },
          requestor: {
            isDisabled: true,
            isActive: false,
            isInvalid: false,
            isValid: false,
          },
          expenses: {
            isDisabled: true,
            isActive: false,
            isInvalid: false,
            isValid: false,
          },
        },
        expanded: {
          productInformation: true,
          problemDescription: false,
          expenses: false,
          requestor: false,
        },
        errors: {},
        submissionError: null,
        ui: {
          activeModal: null,
          modalData: null,
          modalHandlers: null,
        },
      }),

      resetDownstreamSections: assign({
        formData: (ctx) => {
          const sections = ctx.event.sections || [];
          const clearedSections = sections.reduce((acc, section) => {
            acc[section] = {};
            return acc;
          }, {});
          return {
            ...ctx.context.formData,
            ...clearedSections,
          };
        },
        sectionStatus: (ctx) => {
          const sections = ctx.event.sections || [];
          const clearedStatuses = sections.reduce((acc, section) => {
            acc[section] = {
              isDisabled: true,
              isActive: false,
              isInvalid: false,
              isValid: false,
            };
            return acc;
          }, {});
          return {
            ...ctx.context.sectionStatus,
            ...clearedStatuses,
          };
        },
      }),

      // Modal management actions
      openModal: assign({
        ui: (ctx) => {
          const event = ctx.event;
          return {
            ...ctx.context.ui,
            activeModal: event.modal || event.modalType, // Support both 'modal' and 'modalType' for flexibility
            modalData: event.data || event.modalData || null,
            modalHandlers: event.modalHandlers || null,
          };
        },
      }),

      closeModal: assign({
        ui: (ctx) => ({
          ...ctx.context.ui,
          activeModal: null,
          modalData: null,
          modalHandlers: null,
        }),
      }),

      setModalLoading: assign({
        ui: (ctx) => {
          const event = ctx.event;
          return {
            ...ctx.context.ui,
            modalData: {
              ...ctx.context.ui.modalData,
              loading: event.loading || false,
            },
          };
        },
      }),

      setDraftId: assign({
        draftId: (ctx) => {
          const event = ctx.event;
          return event.draftId || null;
        },
      }),
    },
  },
);

export { SECTION_STATUS };
