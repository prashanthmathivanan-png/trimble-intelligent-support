import { describe, it, expect } from "vitest";
import { createCaseFormMachine, SECTION_STATUS } from "./caseFormMachineFactory";
import { createActor } from "xstate";

const WARRANTY_SECTIONS = ["productInformation", "problemDescription", "requestor", "expenses"];

describe("caseFormMachineFactory", () => {
  describe("SECTION_STATUS", () => {
    it("should export section status constants", () => {
      expect(SECTION_STATUS.DISABLED).toBe("disabled");
      expect(SECTION_STATUS.ACTIVE).toBe("active");
      expect(SECTION_STATUS.INVALID).toBe("invalid");
      expect(SECTION_STATUS.VALID).toBe("valid");
    });
  });

  describe("createCaseFormMachine", () => {
    it("should create a machine with default id 'caseForm'", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      expect(machine.id).toBe("caseForm");
    });

    it("should create a machine with a custom id", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS, "warrantyClaim");
      expect(machine.id).toBe("warrantyClaim");
    });

    it("should set the initial state to the first section", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();
      expect(actor.getSnapshot().value).toBe("productInformation");
      actor.stop();
    });

    it("should initialize context with formData keys for each section", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();
      const ctx = actor.getSnapshot().context;
      WARRANTY_SECTIONS.forEach((s) => {
        expect(ctx.formData).toHaveProperty(s);
      });
      actor.stop();
    });

    it("should initialize sectionStatus with first section active and rest disabled", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();
      const ctx = actor.getSnapshot().context;

      expect(ctx.sectionStatus.productInformation.isActive).toBe(true);
      expect(ctx.sectionStatus.productInformation.isDisabled).toBe(false);

      expect(ctx.sectionStatus.problemDescription.isDisabled).toBe(true);
      expect(ctx.sectionStatus.problemDescription.isActive).toBe(false);

      expect(ctx.sectionStatus.requestor.isDisabled).toBe(true);
      expect(ctx.sectionStatus.expenses.isDisabled).toBe(true);
      actor.stop();
    });

    it("should use default claimType of 'warranty'", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();
      expect(actor.getSnapshot().context.claimType).toBe("warranty");
      actor.stop();
    });

    it("should accept a custom claimType via options", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS, "caseForm", { claimType: "rma" });
      const actor = createActor(machine);
      actor.start();
      expect(actor.getSnapshot().context.claimType).toBe("rma");
      actor.stop();
    });

    it("should initialize expanded with first section expanded", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();
      const ctx = actor.getSnapshot().context;
      expect(ctx.expanded.productInformation).toBe(true);
      expect(ctx.expanded.problemDescription).toBe(false);
      actor.stop();
    });

    it("should transition to the next section on VALID event", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();

      actor.send({ type: "PRODUCT_INFORMATION_VALID", section: "productInformation", data: {} });
      expect(actor.getSnapshot().value).toBe("problemDescription");
      actor.stop();
    });

    it("should handle TOGGLE_SECTION_EXPANSION global event", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();

      actor.send({ type: "TOGGLE_SECTION_EXPANSION", section: "productInformation" });
      expect(actor.getSnapshot().context.expanded.productInformation).toBe(false);
      actor.stop();
    });

    it("should handle OPEN_MODAL and CLOSE_MODAL global events", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();

      actor.send({ type: "OPEN_MODAL", modal: "technician", data: { id: 1 } });
      expect(actor.getSnapshot().context.ui.activeModal).toBe("technician");

      actor.send({ type: "CLOSE_MODAL" });
      expect(actor.getSnapshot().context.ui.activeModal).toBeNull();
      actor.stop();
    });

    it("should handle SET_DRAFT_ID global event", () => {
      const machine = createCaseFormMachine(WARRANTY_SECTIONS);
      const actor = createActor(machine);
      actor.start();

      actor.send({ type: "SET_DRAFT_ID", draftId: "draft-123" });
      expect(actor.getSnapshot().context.draftId).toBe("draft-123");
      actor.stop();
    });

    it("should work with a minimal two-section array", () => {
      const machine = createCaseFormMachine(["stepOne", "stepTwo"], "twoStep");
      const actor = createActor(machine);
      actor.start();

      expect(actor.getSnapshot().value).toBe("stepOne");
      actor.send({ type: "STEP_ONE_VALID", section: "stepOne", data: {} });
      expect(actor.getSnapshot().value).toBe("stepTwo");
      actor.stop();
    });

    it("should include SUBMIT event only on the last section", () => {
      const machine = createCaseFormMachine(["a", "b"]);
      const config = machine.config;
      expect(config.states.a.on).not.toHaveProperty("SUBMIT");
      expect(config.states.b.on).toHaveProperty("SUBMIT");
    });
  });
});
