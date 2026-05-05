import { createMachine, assign } from "xstate";

export const ticketReviewMachine = createMachine(
  {
    id: "ticketReview",
    initial: "viewing",
    context: {
      ticketId: null,
      formData: {
        productInformation: {},
        problemDescription: {},
        requestor: {},
        expenses: {},
      },
      sectionStatus: {
        productInformation: {
          isDisabled: true,
        },
        problemDescription: {
          isDisabled: true,
        },
        requestor: {
          isDisabled: true,
        },
        expenses: {
          isDisabled: true,
        },
      },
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
      }),
    },
  },
);
