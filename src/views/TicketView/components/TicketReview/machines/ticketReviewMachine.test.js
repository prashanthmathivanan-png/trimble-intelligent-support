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

  it("should have initial context with empty formData sections", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    const context = actor.getSnapshot().context;
    expect(context.formData).toBeDefined();
    expect(context.formData.productInformation).toEqual({});
    expect(context.formData.problemDescription).toEqual({});
    expect(context.formData.requestor).toEqual({});
    expect(context.formData.expenses).toEqual({});
    actor.stop();
  });

  it("should have all sections disabled in initial state", () => {
    const actor = createActor(ticketReviewMachine);
    actor.start();

    const context = actor.getSnapshot().context;
    expect(context.sectionStatus.productInformation.isDisabled).toBe(true);
    expect(context.sectionStatus.problemDescription.isDisabled).toBe(true);
    expect(context.sectionStatus.requestor.isDisabled).toBe(true);
    expect(context.sectionStatus.expenses.isDisabled).toBe(true);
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
    expect(initialContext.formData.productInformation).toEqual({});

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
    });

    const updatedContext = actor.getSnapshot().context;
    expect(updatedContext.formData.productInformation.serialNumber).toBe(
      "SN456",
    );
    expect(updatedContext.formData.productInformation.partNumber).toBe("PN789");
    actor.stop();
  });

  it("should have loadTicketData action defined", () => {
    expect(ticketReviewMachine.implementations.actions).toHaveProperty(
      "loadTicketData",
    );
  });

  it("should preserve sectionStatus when loading ticket data", () => {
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
    });

    const context = actor.getSnapshot().context;
    expect(context.sectionStatus.productInformation.isDisabled).toBe(true);
    expect(context.sectionStatus.problemDescription.isDisabled).toBe(true);
    actor.stop();
  });
});
