import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { useProblemDraftHydration } from "./problemSectionHooks";

const HydrationHarness = ({
  isDraft,
  draftData,
  draftLoadingStatus,
  sectionKey,
  markSectionAsLoaded,
  waitForSectionKey,
}) => {
  const [formValues, setFormValues] = useState({
    subject: "",
    description: "",
  });

  useProblemDraftHydration({
    isDraft,
    draftData,
    draftLoadingStatus,
    sectionKey,
    setFormValues,
    markSectionAsLoaded,
    waitForSectionKey,
  });

  return <div data-testid="subject-value">{formValues.subject}</div>;
};

describe("useProblemDraftHydration", () => {
  it("hydrates values and marks section loaded", async () => {
    const markSectionAsLoaded = vi.fn();

    render(
      <HydrationHarness
        isDraft={true}
        draftData={{ subject: "Hydrated subject", description: "Hydrated description" }}
        draftLoadingStatus={{ done: false, serviceProblem: false }}
        sectionKey="serviceProblem"
        markSectionAsLoaded={markSectionAsLoaded}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("subject-value").textContent).toBe("Hydrated subject");
    });

    expect(markSectionAsLoaded).toHaveBeenCalledWith("serviceProblem");
  });

  it("waits for dependency section before hydrating", async () => {
    const markSectionAsLoaded = vi.fn();

    render(
      <HydrationHarness
        isDraft={true}
        draftData={{ subject: "Should not hydrate yet" }}
        draftLoadingStatus={{ done: false, repairProblem: false, repairProductInfo: false }}
        sectionKey="repairProblem"
        waitForSectionKey="repairProductInfo"
        markSectionAsLoaded={markSectionAsLoaded}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("subject-value").textContent).toBe("");
    });
    expect(markSectionAsLoaded).not.toHaveBeenCalled();
  });
});
