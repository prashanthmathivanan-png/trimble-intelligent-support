import { describe, it, expect } from "vitest";
import { createActor } from "xstate";
import { ticketReviewMachine } from "./ticketReviewMachine";

describe("ticketReviewMachine", () => {
  it("should start in viewing state", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    expect(actor.getSnapshot().value).toBe("viewing");
    actor.stop();
  });

  it("should have initial context with null ticketId", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    const context = actor.getSnapshot().context;
    expect(context.ticketId).toBeNull();
    actor.stop();
  });

  it("should have initial context with empty formData", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    const context = actor.getSnapshot().context;
    expect(context.formData).toEqual({});
    actor.stop();
  });

  it("should have empty sectionStatus in initial state", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    const context = actor.getSnapshot().context;
    expect(context.sectionStatus).toEqual({});
    actor.stop();
  });

  it("should handle LOAD_TICKET_DATA event", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    const ticketData = {
      productInformation: { serialNumber: "SN123" },
      problemDescription: { subject: "Test Issue" },
      requestor: { contact: "John Doe" },
      expenses: { totalAmount: 100 },
    };

    actor.send({
      type: "LOAD_TICKET_DATA",
      data: ticketData,
      ticketId: "TICKET-123",
      sections: ["productInformation", "problemDescription", "requestor", "expenses"],
    });

    const context = actor.getSnapshot().context;
    expect(context.ticketId).toBe("TICKET-123");
    expect(context.formData).toEqual(ticketData);
    actor.stop();
  });

  it("should remain in viewing state after loading ticket data", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    actor.send({
      type: "LOAD_TICKET_DATA",
      data: {},
      ticketId: "TICKET-123",
    });

    expect(actor.getSnapshot().value).toBe("viewing");
    actor.stop();
  });

  it("should update formData when LOAD_TICKET_DATA is sent", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    const initialContext = actor.getSnapshot().context;
    expect(initialContext.formData).toEqual({});

    const newData = {
      productInformation: { serialNumber: "SN456", partNumber: "PN789" },
      problemDescription: {},
      requestor: {},
      expenses: {},
    };

    actor.send({
      type: "LOAD_TICKET_DATA",
      data: newData,
      ticketId: "TICKET-456",
      sections: ["productInformation", "problemDescription", "requestor", "expenses"],
    });

    const updatedContext = actor.getSnapshot().context;
    expect(updatedContext.formData.productInformation.serialNumber).toBe("SN456");
    expect(updatedContext.formData.productInformation.partNumber).toBe("PN789");
    actor.stop();
  });

  it("should disable RMA family sections when passed as sections on LOAD_TICKET_DATA", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    actor.send({
      type: "LOAD_TICKET_DATA",
      data: {
        rmaProductInformation: {},
        rmaCaseType: {},
        rmaProblem: {},
        rmaRequestor: {},
      },
      ticketId: "TICKET-800",
      sections: ["rmaProductInformation", "rmaCaseType", "rmaProblem", "rmaRequestor"],
    });

    const context = actor.getSnapshot().context;
    expect(context.sectionStatus.rmaCaseType.isDisabled).toBe(true);
    expect(context.sectionStatus.rmaProblem.isDisabled).toBe(true);
    expect(context.sectionStatus.rmaRequestor.isDisabled).toBe(true);
    actor.stop();
  });

  it("should have loadTicketData action defined", () => {
    expect(ticketReviewMachine.implementations.actions).toHaveProperty("loadTicketData");
  });

  it("should create sectionStatus from passed sections", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    actor.send({
      type: "LOAD_TICKET_DATA",
      data: {
        productInformation: {},
        problemDescription: {},
        requestor: {},
        expenses: {},
      },
      ticketId: "TICKET-789",
      sections: ["productInformation", "problemDescription", "requestor", "expenses"],
    });

    const context = actor.getSnapshot().context;
    expect(context.sectionStatus.productInformation.isDisabled).toBe(true);
    expect(context.sectionStatus.problemDescription.isDisabled).toBe(true);
    actor.stop();
  });

  it("should infer sectionStatus from section-like formData keys", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    actor.send({
      type: "LOAD_TICKET_DATA",
      data: {
        serviceProblem: {},
        serviceContact: {},
        caseNumber: "500WF00000qtQ8nYAE",
      },
      ticketId: "TICKET-790",
    });

    const context = actor.getSnapshot().context;
    expect(context.sectionStatus.serviceProblem.isDisabled).toBe(true);
    expect(context.sectionStatus.serviceContact.isDisabled).toBe(true);
    expect(context.sectionStatus.caseNumber).toBeUndefined();
    actor.stop();
  });
});
