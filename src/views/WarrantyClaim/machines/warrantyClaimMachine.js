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

// Declarative dependency map: a section is enabled (`isDisabled: false`)
// only when every dependency is currently `isValid`. With free-scroll the
// page no longer steps strictly through SECTIONS in order; the rule is:
//   - problemDescription needs productInformation (serial / part number).
//   - requestor and expenses BOTH need problemDescription (and transitively
//     productInformation), but they no longer gate each other.
const SECTION_DEPENDENCIES = {
  productInformation: [],
  problemDescription: ["productInformation"],
  requestor: ["productInformation", "problemDescription"],
  expenses: ["productInformation", "problemDescription"],
};

// Recompute every section's `isDisabled` from the dependency map and the
// current validity of each section. A section that becomes disabled is
// also stripped of any `isInvalid` flag — greyed-out sections must never
// also paint red, since "you can't fill this yet" and "you skipped this"
// are different signals to the user.
const recomputeDisabledFromDeps = (sectionStatus) => {
  const next = { ...sectionStatus };
  for (const section of Object.keys(SECTION_DEPENDENCIES)) {
    const deps = SECTION_DEPENDENCIES[section] || [];
    const allDepsValid = deps.every((dep) => next[dep]?.isValid);
    const isDisabled = !allDepsValid;
    const current = next[section] || {};
    next[section] = {
      ...current,
      isDisabled,
      // Clear any stale invalid flag when the section becomes disabled.
      isInvalid: isDisabled ? false : current.isInvalid,
    };
  }
  return next;
};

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
      // Free-scroll bookkeeping. A section flips to `isInvalid: true` only
      // after the user has *touched* it (scrolled into view, clicked the
      // bar segment, expanded it) — or after they hit Submit. Until then
      // we don't punish exploration.
      submitAttempted: false,
      touched: {},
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
      // Free-scroll: page dispatches this once a section's bar segment
      // crosses a "you've definitely seen this" scroll threshold (or when
      // the user clicks the bar segment / expands the section). After this
      // any failed validation on the section will flip it red.
      SECTION_TOUCHED: {
        actions: "markSectionTouched",
      },
      // Submit fired with at least one section still empty. Paints every
      // not-yet-valid section red regardless of touch state.
      ATTEMPT_SUBMIT: {
        actions: "flagSubmitAttempted",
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

      markSectionValid: assign((ctx) => {
        const event = ctx.event;
        const section = event.section;
        if (!section) return ctx.context;

        let sectionStatus = {
          ...ctx.context.sectionStatus,
          [section]: {
            ...ctx.context.sectionStatus[section],
            isInvalid: false,
            isValid: true,
            isActive: false,
          },
        };
        // Becoming valid may unlock dependent sections (e.g. validating
        // problemDescription enables both requestor and expenses).
        sectionStatus = recomputeDisabledFromDeps(sectionStatus);

        return { ...ctx.context, sectionStatus };
      }),

      markSectionInvalid: assign((ctx) => {
        const event = ctx.event;
        const section = event.section;
        if (!section) return ctx.context;

        // Visually flag the section red only if the user has shown they've
        // engaged with it — touched (scroll/click/expand) or submit attempt.
        // Otherwise we just clear isValid silently so dependent sections
        // re-disable correctly without painting red over still-undiscovered
        // territory.
        const touched = ctx.context.touched || {};
        const submitAttempted = ctx.context.submitAttempted === true;
        const shouldShowInvalid = touched[section] === true || submitAttempted;

        let sectionStatus = {
          ...ctx.context.sectionStatus,
          [section]: {
            ...ctx.context.sectionStatus[section],
            isInvalid: shouldShowInvalid,
            isValid: false,
          },
        };
        // Becoming invalid may re-disable dependent sections (e.g.
        // problemDescription going invalid greys out requestor + expenses).
        sectionStatus = recomputeDisabledFromDeps(sectionStatus);

        return { ...ctx.context, sectionStatus };
      }),

      markSectionTouched: assign((ctx) => {
        const event = ctx.event;
        const section = event.section;
        if (!section) return ctx.context;

        const current = ctx.context.sectionStatus[section];
        const alreadyTouched = ctx.context.touched?.[section] === true;
        const wouldPromoteInvalid =
          current &&
          !current.isValid &&
          !current.isDisabled &&
          !current.isInvalid;

        // Page may fire SECTION_TOUCHED on every scroll for the same id;
        // bail out without producing a new context if nothing would change.
        if (alreadyTouched && !wouldPromoteInvalid) return ctx.context;

        const touched = {
          ...(ctx.context.touched || {}),
          [section]: true,
        };

        const sectionStatus = { ...ctx.context.sectionStatus };
        if (wouldPromoteInvalid) {
          sectionStatus[section] = { ...current, isInvalid: true };
        }

        return { ...ctx.context, touched, sectionStatus };
      }),

      flagSubmitAttempted: assign((ctx) => {
        const sectionStatus = { ...ctx.context.sectionStatus };

        // Every still-empty enabled section flips red. We never paint
        // a disabled section red — its dependencies aren't met yet, so
        // "you skipped this" doesn't apply.
        Object.keys(sectionStatus).forEach((section) => {
          const s = sectionStatus[section];
          if (s && !s.isValid && !s.isDisabled) {
            sectionStatus[section] = { ...s, isInvalid: true };
          }
        });

        // Mark every enabled section as touched too, so subsequent
        // markSectionInvalid calls (re-emitted on field changes) keep
        // the red state without losing it on the next edit.
        const touched = { ...(ctx.context.touched || {}) };
        Object.keys(sectionStatus).forEach((section) => {
          if (!sectionStatus[section]?.isDisabled) touched[section] = true;
        });

        return {
          ...ctx.context,
          sectionStatus,
          touched,
          submitAttempted: true,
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
        submitAttempted: false,
        touched: {},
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
