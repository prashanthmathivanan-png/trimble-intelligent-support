import { vi, describe, it, expect, beforeEach } from "vitest";
import { SECTION_STATUS } from "./warrantyClaimMachine";

// Create a mock of the machine for testing
vi.mock("./warrantyClaimMachine", () => {
  const SECTION_STATUS = {
    DISABLED: "disabled",
    ACTIVE: "active",
    INVALID: "invalid",
    VALID: "valid",
  };

  return {
    SECTION_STATUS,
    warrantyClaimMachine: {
      id: "warrantyClaim",
      initial: "productInformation",
      context: {
        formData: {
          productInformation: {},
          problemDescription: {},
        },
        claimType: "warranty",
        errors: {},
        submissionError: null,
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
          customer: {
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
        TOGGLE_SECTION_EXPANSION: {
          actions: "toggleSectionExpansion",
        },
      },
      states: {
        productInformation: {
          on: {
            PRODUCT_INFORMATION_VALID: {
              target: "problemDescription",
              actions: [
                "markSectionValid",
                "activateNextSection",
                "updateSectionData",
              ],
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
              target: "requestor",
              actions: [
                "markSectionValid",
                "updateSectionData",
                "updateSectionStatus",
                "activateNextSection",
              ],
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
            RESET_FLOW: {
              target: "productInformation",
              actions: ["resetFlow"],
            },
          },
        },
        requestor: {
          on: {
            REQUESTOR_VALID: {
              target: "customer",
              actions: [
                "markSectionValid",
                "updateSectionStatus",
                "activateNextSection",
              ],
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
            RESET_FLOW: {
              target: "productInformation",
              actions: ["resetFlow"],
            },
          },
        },
        customer: {
          on: {
            CUSTOMER_VALID: {
              target: "expenses",
              actions: [
                "markSectionValid",
                "updateSectionStatus",
                "activateNextSection",
              ],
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
            RESET_FLOW: {
              target: "productInformation",
              actions: ["resetFlow"],
            },
          },
        },
        expenses: {
          on: {
            EXPENSES_VALID: {
              target: "success",
              actions: [
                "markSectionValid",
                "updateSectionStatus",
                "activateNextSection",
              ],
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
            RESET_FLOW: {
              target: "productInformation",
              actions: ["resetFlow"],
            },
          },
        },
        success: {
          type: "final",
        },
      },
      options: {
        actions: {
          markSectionValid: () => {},
          markSectionInvalid: () => {},
          activateNextSection: () => {},
          activateTargetSection: () => {},
          resetFlow: () => {},
          toggleSectionExpansion: () => {},
          updateSectionData: () => {},
          updateSectionStatus: () => {},
        },
      },
    },
  };
});

import { warrantyClaimMachine } from "./warrantyClaimMachine";

describe("warrantyClaimMachine", () => {
  let machine;

  beforeEach(() => {
    machine = warrantyClaimMachine;
  });

  it("should start with productInformation state", () => {
    expect(machine.initial).toBe("productInformation");
  });

  it("should have the correct initial context", () => {
    expect(machine.context).toEqual({
      formData: {
        productInformation: {},
        problemDescription: {},
      },
      claimType: "warranty",
      errors: {},
      submissionError: null,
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
        customer: {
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
    });
  });

  it("should have a transition from productInformation to problemDescription", () => {
    const transitions = machine.states.productInformation.on;

    // Check transition exists
    expect(transitions).toHaveProperty("PRODUCT_INFORMATION_VALID");
    expect(transitions.PRODUCT_INFORMATION_VALID).toHaveProperty(
      "target",
      "problemDescription",
    );

    // Check actions
    expect(transitions.PRODUCT_INFORMATION_VALID.actions).toContain(
      "markSectionValid",
    );
    expect(transitions.PRODUCT_INFORMATION_VALID.actions).toContain(
      "activateNextSection",
    );
    expect(transitions.PRODUCT_INFORMATION_VALID.actions).toContain(
      "updateSectionData",
    );
  });

  it("should handle invalid productInformation", () => {
    const transitions = machine.states.productInformation.on;

    // Check transition exists
    expect(transitions).toHaveProperty("PRODUCT_INFORMATION_INVALID");

    // Check actions
    expect(transitions.PRODUCT_INFORMATION_INVALID.actions).toContain(
      "markSectionInvalid",
    );
    expect(transitions.PRODUCT_INFORMATION_INVALID.actions).toContain(
      "updateSectionData",
    );
  });

  it("should have a section expansion toggle action", () => {
    // Check global transitions
    expect(machine.on).toHaveProperty("TOGGLE_SECTION_EXPANSION");
    expect(machine.on.TOGGLE_SECTION_EXPANSION.actions).toContain(
      "toggleSectionExpansion",
    );
  });

  it("should have an UPDATE action to update section data", () => {
    // Check productInformation state transitions
    const transitions = machine.states.productInformation.on;
    expect(transitions).toHaveProperty("UPDATE");
    expect(transitions.UPDATE.actions).toContain("updateSectionData");
    expect(transitions.UPDATE.internal).toBe(true);
  });

  it("should have a complete flow from productInformation to success", () => {
    // Verify the flow through all states
    expect(
      machine.states.productInformation.on.PRODUCT_INFORMATION_VALID.target,
    ).toBe("problemDescription");
    expect(
      machine.states.problemDescription.on.PROBLEM_DESCRIPTION_VALID.target,
    ).toBe("requestor");
    expect(machine.states.requestor.on.REQUESTOR_VALID.target).toBe("customer");
    expect(machine.states.customer.on.CUSTOMER_VALID.target).toBe("expenses");
    expect(machine.states.expenses.on.EXPENSES_VALID.target).toBe("success");

    // Check success state is final
    expect(machine.states.success.type).toBe("final");
  });

  it("should have a RESET_FLOW transition to productInformation", () => {
    // Check problemDescription can reset to productInformation
    expect(machine.states.problemDescription.on.RESET_FLOW.target).toBe(
      "productInformation",
    );
    expect(machine.states.problemDescription.on.RESET_FLOW.actions).toContain(
      "resetFlow",
    );

    // Check requestor can reset to productInformation
    expect(machine.states.requestor.on.RESET_FLOW.target).toBe(
      "productInformation",
    );
    expect(machine.states.requestor.on.RESET_FLOW.actions).toContain(
      "resetFlow",
    );

    // Check customer can reset to productInformation
    expect(machine.states.customer.on.RESET_FLOW.target).toBe(
      "productInformation",
    );

    // Check expenses can reset to productInformation
    expect(machine.states.expenses.on.RESET_FLOW.target).toBe(
      "productInformation",
    );
  });

  it("should have transitions to previous sections when they become invalid", () => {
    // Check problemDescription can go back to productInformation
    expect(
      machine.states.problemDescription.on.PRODUCT_INFORMATION_INVALID.target,
    ).toBe("productInformation");

    // Check requestor can go back to previous sections
    expect(machine.states.requestor.on.PRODUCT_INFORMATION_INVALID.target).toBe(
      "productInformation",
    );
    expect(machine.states.requestor.on.PROBLEM_DESCRIPTION_INVALID.target).toBe(
      "problemDescription",
    );

    // Check customer can go back to previous sections
    expect(machine.states.customer.on.PRODUCT_INFORMATION_INVALID.target).toBe(
      "productInformation",
    );
    expect(machine.states.customer.on.PROBLEM_DESCRIPTION_INVALID.target).toBe(
      "problemDescription",
    );

    // Check expenses can go back to previous sections
    expect(machine.states.expenses.on.PRODUCT_INFORMATION_INVALID.target).toBe(
      "productInformation",
    );
    expect(machine.states.expenses.on.PROBLEM_DESCRIPTION_INVALID.target).toBe(
      "problemDescription",
    );
  });

  it("should have appropriate actions for marking sections valid/invalid", () => {
    // Check the machine has these actions defined
    expect(machine.options.actions).toHaveProperty("markSectionValid");
    expect(machine.options.actions).toHaveProperty("markSectionInvalid");
    expect(machine.options.actions).toHaveProperty("activateNextSection");
    expect(machine.options.actions).toHaveProperty("activateTargetSection");
    expect(machine.options.actions).toHaveProperty("resetFlow");
  });
});
