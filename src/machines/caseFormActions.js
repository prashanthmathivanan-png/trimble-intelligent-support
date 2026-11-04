import { assign } from "xstate";

/**
 * Creates all shared XState actions for case form machines.
 * SECTIONS is passed as a parameter so the actions are not bound to a specific set of sections.
 *
 * @param {string[]} sections - Ordered array of section names
 * @returns {Object} Action implementations for XState machine config
 */
export const createCaseFormActions = (sections) => ({
  updateSectionStatus: assign({
    sectionStatus: (ctx) => {
      const event = ctx.event;
      const currentState = event.state?.value;
      if (!currentState) return ctx.context.sectionStatus;

      return Object.keys(ctx.context.sectionStatus).reduce(
        (acc, section) => {
          if (section === currentState) {
            acc[section] = {
              ...ctx.context.sectionStatus[section],
              isActive: true,
              isDisabled: false,
            };
          } else {
            acc[section] = {
              ...ctx.context.sectionStatus[section],
              isActive: false,
            };
          }
          return acc;
        },
        { ...ctx.context.sectionStatus }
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

    sectionStatus[section] = {
      ...sectionStatus[section],
      isInvalid: true,
      isValid: false,
    };

    expanded[section] = true;

    const currentIndex = sections.indexOf(section);
    if (currentIndex >= 0) {
      for (let i = currentIndex + 1; i < sections.length; i++) {
        const upcomingSection = sections[i];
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
    const currentIndex = sections.indexOf(currentSection);

    if (currentIndex < 0 || currentIndex >= sections.length - 1) {
      return ctx.context;
    }

    const nextSection = sections[currentIndex + 1];

    return {
      ...ctx.context,
      sectionStatus: {
        ...ctx.context.sectionStatus,
        [nextSection]: {
          ...ctx.context.sectionStatus[nextSection],
          isDisabled: false,
          isActive: true,
          hasBeenEnabled: true,
        },
        [currentSection]: {
          ...ctx.context.sectionStatus[currentSection],
          isActive: false,
        },
      },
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

    Object.keys(sectionStatusResult).forEach((section) => {
      sectionStatusResult[section] = {
        ...sectionStatusResult[section],
        isActive: false,
      };
      expandedResult[section] = false;
    });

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
    submissionError: (ctx) => ctx.event.data,
  }),

  toggleSectionExpansion: assign({
    expanded: (ctx) => {
      const event = ctx.event;
      if (!event.section || typeof event.section !== "string") {
        return ctx.context.expanded || {};
      }

      const defaultExpanded = sections.reduce((acc, s, i) => {
        acc[s] = i === 0;
        return acc;
      }, {});

      const currentExpanded = ctx.context.expanded || defaultExpanded;

      return {
        ...currentExpanded,
        [event.section]: !currentExpanded[event.section],
      };
    },
  }),

  disableFollowingSections: assign({
    sectionStatus: (ctx) => {
      const event = ctx.event;
      const currentSection = event.section || event._event?.origin;
      const currentIndex = sections.indexOf(currentSection);

      if (currentIndex < 0) return ctx.context.sectionStatus;

      const result = { ...ctx.context.sectionStatus };

      for (let i = currentIndex + 1; i < sections.length; i++) {
        result[sections[i]] = {
          ...result[sections[i]],
          isDisabled: true,
          isActive: false,
          isValid: false,
          isInvalid: false,
        };
      }

      return result;
    },
  }),

  resetFlow: assign((ctx) => {
    const formData = {};
    const sectionStatus = {};
    const expanded = {};

    sections.forEach((s, i) => {
      formData[s] = {};
      sectionStatus[s] = {
        isDisabled: i !== 0,
        isActive: i === 0,
        isInvalid: false,
        isValid: false,
        hasBeenEnabled: i === 0,
      };
      expanded[s] = i === 0;
    });

    return {
      ...ctx.context,
      formData,
      sectionStatus,
      expanded,
      errors: {},
      submissionError: null,
      ui: {
        activeModal: null,
        modalData: null,
        modalHandlers: null,
      },
    };
  }),

  resetDownstreamSections: assign({
    formData: (ctx) => {
      const targetSections = ctx.event.sections || [];
      const clearedSections = targetSections.reduce((acc, section) => {
        acc[section] = {};
        return acc;
      }, {});
      return {
        ...ctx.context.formData,
        ...clearedSections,
      };
    },
    sectionStatus: (ctx) => {
      const targetSections = ctx.event.sections || [];
      const clearedStatuses = targetSections.reduce((acc, section) => {
        acc[section] = {
          isDisabled: true,
          isActive: false,
          isInvalid: false,
          isValid: false,
          hasBeenEnabled: false,
        };
        return acc;
      }, {});
      return {
        ...ctx.context.sectionStatus,
        ...clearedStatuses,
      };
    },
  }),

  openModal: assign({
    ui: (ctx) => {
      const event = ctx.event;
      return {
        ...ctx.context.ui,
        activeModal: event.modal || event.modalType,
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
});
