import { createMachine, assign } from "xstate";

const NON_SECTION_KEYS = new Set([
  "caseNumber",
  "caseType",
  "status",
  "origin",
  "mtpCaseNumber",
  "externalCaseStatus",
  "submittedAt",
  "isCaseData",
  "attachments",
  "totalAttachments",
  "meta",
  "resolution",
]);

const buildSectionStatus = (data = {}, sections = []) => {
  const sectionIds =
    Array.isArray(sections) && sections.length > 0
      ? sections
      : Object.keys(data).filter(
          (key) =>
            !NON_SECTION_KEYS.has(key) &&
            data[key] &&
            typeof data[key] === "object" &&
            !Array.isArray(data[key])
        );

  return sectionIds.reduce((acc, sectionId) => {
    acc[sectionId] = { isDisabled: true };
    return acc;
  }, {});
};

export const ticketReviewMachine = createMachine(
  {
    id: "ticketReview",
    initial: "viewing",
    context: {
      ticketId: null,
      formData: {},
      sectionStatus: {},
    },

    states: {
      viewing: {
        on: {
          LOAD_TICKET_DATA: {
            actions: "loadTicketData",
          },
        },
      },
    },
  },
  {
    actions: {
      loadTicketData: assign({
        formData: (ctx) => {
          return ctx.event.data;
        },
        ticketId: (ctx) => {
          return ctx.event.ticketId;
        },
        sectionStatus: (ctx) => {
          const nextData = ctx.event.data || {};
          const nextSections = ctx.event.sections || [];
          return buildSectionStatus(nextData, nextSections);
        },
      }),
    },
  }
);
