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
  "customer",
  "expenses",
];

export const warrantyClaimMachine = createMachine(
  {
    /** @xstate-layout N4IgpgJg5mDOIC5QHcCGAndqB2AXAngMIA2qAlgLYB0ADugPYQCuAxrgJLYBm96FquMvWwBiAMoBRACoB9AGoBBADLsAIgG0ADAF1EoGvVhlBwvSHyIAjJssBmKgBYAnLYAcrgKy2bHp5Y8ANCAAHoi2AOzhVK6WAEzOtgBsieG2lg52AL6ZQWiYOAQk5NR0jKwc3Lz8JqKSsuwAcooqGjpmBkY1ZqEITh5UafEuyanpdkEWCHGaTlTxbp7e-n4e2bkYWHhEpJS0DMxsnDx8AkKiAKoACqoKUhJaukggHcZn3YgujomuqeEemol0h4YhNEDF7E4XE4HCkZrFYjE1iA8ptCjsSgwAEbEMAUVRwFjoMg0GriaTyZRqB7tQyvUxPSaWOyxKiaVxpZmA6FeII9azuaIpSwpDyxYUONxIlEFbbFPb0bG4-GwQnE0l1GSNZpUtpPF5dJ58tmuQXhYV-MWJCWuUFTNkOVnspm2WJchxeKUbGVFXalRV4glEklnERXG53al62kG0A9dmaVkuM0OFMeSyuWK2lws4FpcIwxJ9GLhbI5EDYRhwMzSrY+ig0zpvQ2IDJUfyJeYjNIZWy28KuxxQzQzF2uRIzT35Wvo+UHCrHapN-TRpchMGzdudlLd8bmKw2ewJdxeHwrSeo2W+rE4gMqoMx54r+mxxDhSGOWJOEai8VJW3Olk2Q5F03Q9MsazROVYFYFg4HgKNG2fNcEBhF0qHCGJrFSBxwmHQI9wQNJNAdM1-EsJxNDfQEUlLTIgA */
    id: "warrantyClaim",
    initial: "productInformation",
    context: {
      formData: {
        productInformation: {},
        problemDescription: {},
        requestor: {},
        customer: {},
        expenses: {},
      },
      claimType: "warranty",
      errors: {},
      submissionError: null,
      // Whether the user has attempted to submit at least once.
      // Used to gate when red "missing field" styling kicks in for skipped sections.
      submitAttempted: false,
      // Tracks which sections the user has interacted with (opened or scrolled to).
      // Until a section is touched, we render it as neutral instead of red,
      // so exploration isn't punished.
      touched: {
        productInformation: true,
        problemDescription: false,
        requestor: false,
        customer: false,
        expenses: false,
      },
      // Track expanded state for each section
      expanded: {
        productInformation: true,
        problemDescription: false,
        requestor: false,
        customer: false,
        expenses: false,
      },
      sectionStatus: {
        productInformation: {
          isDisabled: false,
          isActive: true,
          isInvalid: false,
          isValid: false,
        },
        problemDescription: {
          isDisabled: false,
          isActive: false,
          isInvalid: false,
          isValid: false,
        },
        requestor: {
          isDisabled: false,
          isActive: false,
          isInvalid: false,
          isValid: false,
        },
        customer: {
          isDisabled: false,
          isActive: false,
          isInvalid: false,
          isValid: false,
        },
        expenses: {
          isDisabled: false,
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
      // Marks a section as touched (user has opened/scrolled to it). Keeps red
      // states from appearing for sections the user has never visited.
      SECTION_TOUCHED: {
        actions: "markSectionTouched",
      },
      // Marks the form as submit-attempted; downstream UI uses this to flip
      // every empty required section to red at once.
      ATTEMPT_SUBMIT: {
        actions: "flagSubmitAttempted",
      },
      RESET_FLOW: {
        actions: "resetFlow",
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
            target: "customer",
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

      customer: {
        on: {
          CUSTOMER_VALID: {
            actions: [
              "markSectionValid",
              "updateSectionStatus",
              "activateNextSection",
            ],
            target: "expenses",
          },
          CUSTOMER_INVALID: {
            actions: ["markSectionInvalid"],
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
          REQUESTOR_INVALID: {
            target: "requestor",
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
            actions: [
              "markSectionValid",
              "updateSectionStatus",
              "activateNextSection",
            ],
            target: "success",
          },
          EXPENSES_INVALID: {
            actions: ["markSectionInvalid"],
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
        const touched = ctx.context.touched || {};

        // Only flag a section as visually "invalid" once the user has either
        // touched it or attempted to submit. Otherwise we just clear isValid
        // so we don't punish exploration.
        const shouldShowInvalid =
          touched[section] === true || ctx.context.submitAttempted === true;

        sectionStatus[section] = {
          ...sectionStatus[section],
          isInvalid: shouldShowInvalid,
          isValid: false,
        };

        // Note: we intentionally do NOT collapse/expand or disable any other
        // sections here. With free navigation, every section is reachable
        // regardless of upstream validity.
        return {
          ...ctx.context,
          sectionStatus,
        };
      }),

      markSectionTouched: assign((ctx) => {
        const event = ctx.event;
        const section = event.section;
        if (!section) return ctx.context;

        const touched = {
          ...(ctx.context.touched || {}),
          [section]: true,
        };

        // If the section was already known to be empty (isValid=false),
        // promote it to isInvalid now that the user has visited it.
        const sectionStatus = { ...ctx.context.sectionStatus };
        const current = sectionStatus[section];
        if (current && !current.isValid) {
          sectionStatus[section] = { ...current, isInvalid: true };
        }

        return {
          ...ctx.context,
          touched,
          sectionStatus,
        };
      }),

      flagSubmitAttempted: assign((ctx) => {
        const sectionStatus = { ...ctx.context.sectionStatus };

        // On submit attempt, every still-empty section flips to red.
        Object.keys(sectionStatus).forEach((section) => {
          if (!sectionStatus[section]?.isValid) {
            sectionStatus[section] = {
              ...sectionStatus[section],
              isInvalid: true,
            };
          }
        });

        // Mark every section as touched so future markSectionInvalid calls
        // (re-emitted on field changes) keep the red state.
        const touched = Object.keys(ctx.context.touched || {}).reduce(
          (acc, section) => {
            acc[section] = true;
            return acc;
          },
          {},
        );

        return {
          ...ctx.context,
          submitAttempted: true,
          sectionStatus,
          touched,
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
          // Mark next section as the current "active" one (used by the
          // progress bar to indicate "you're here"). We no longer disable
          // anything, and we no longer force-expand the next section —
          // users now drive their own scroll/expansion.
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
            customer: false,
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
          customer: {},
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
            isDisabled: false,
            isActive: false,
            isInvalid: false,
            isValid: false,
          },
          requestor: {
            isDisabled: false,
            isActive: false,
            isInvalid: false,
            isValid: false,
          },
          customer: {
            isDisabled: false,
            isActive: false,
            isInvalid: false,
            isValid: false,
          },
          expenses: {
            isDisabled: false,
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
          customer: false,
        },
        touched: {
          productInformation: true,
          problemDescription: false,
          requestor: false,
          customer: false,
          expenses: false,
        },
        submitAttempted: false,
        errors: {},
        submissionError: null,
      }),
    },
  },
);

export { SECTION_STATUS };
