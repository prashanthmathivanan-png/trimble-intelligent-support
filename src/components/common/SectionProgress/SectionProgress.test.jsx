import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SectionProgress from "./SectionProgress";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcIcon: ({ name, size, customClass }) => (
    <span
      data-testid={`modus-icon-${name}`}
      data-size={size}
      className={customClass}
    >
      {name}
    </span>
  ),
  ModusWcTypography: ({ children, customClass, size, weight }) => (
    <span
      data-testid="modus-typography"
      className={customClass}
      data-size={size}
      data-weight={weight}
    >
      {children}
    </span>
  ),
}));

describe("SectionProgress", () => {
  // Capture the IntersectionObserver instances created by the component so
  // tests can simulate scroll events.
  let observers;
  let originalIO;

  beforeEach(() => {
    observers = [];
    originalIO = window.IntersectionObserver;

    class MockIntersectionObserver {
      constructor(cb, options) {
        this.cb = cb;
        this.options = options;
        this.observed = [];
        observers.push(this);
      }
      observe(el) {
        this.observed.push(el);
      }
      unobserve(el) {
        this.observed = this.observed.filter((e) => e !== el);
      }
      disconnect() {
        this.observed = [];
      }
      // Test helper: simulate one or more entries.
      trigger(entries) {
        this.cb(entries);
      }
    }

    window.IntersectionObserver = MockIntersectionObserver;

    // requestAnimationFrame is used to defer observer setup; flush it
    // synchronously so tests don't have to await it.
    window.requestAnimationFrame = (cb) => {
      cb();
      return 1;
    };
    window.cancelAnimationFrame = () => {};
  });

  afterEach(() => {
    window.IntersectionObserver = originalIO;
  });

  const buildSections = () => {
    const sectionA = document.createElement("div");
    const sectionB = document.createElement("div");
    return [
      {
        sections: [
          { id: "a", label: "Alpha", getNode: () => sectionA },
          { id: "b", label: "Beta", getNode: () => sectionB },
        ],
        sectionA,
        sectionB,
      },
    ][0];
  };

  it("renders one button per section with the section label", () => {
    const { sections } = buildSections();
    render(<SectionProgress sections={sections} sectionStatus={{}} />);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(2);
  });

  it("shows a completion summary based on isValid sections", () => {
    const { sections } = buildSections();
    render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ a: { isValid: true } }}
      />,
    );
    expect(screen.getByText("1 of 2 sections complete")).toBeInTheDocument();
  });

  it("applies the valid state class when a section is complete", () => {
    const { sections } = buildSections();
    const { container } = render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ a: { isValid: true } }}
      />,
    );
    const validStep = container.querySelector(".section-progress-step--valid");
    expect(validStep).not.toBeNull();
    expect(validStep.textContent).toContain("Alpha");
  });

  it("applies the invalid state class and exposes aria-invalid", () => {
    const { sections } = buildSections();
    const { container } = render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ b: { isInvalid: true } }}
      />,
    );
    const invalidStep = container.querySelector(
      ".section-progress-step--invalid",
    );
    expect(invalidStep).not.toBeNull();
    expect(invalidStep.getAttribute("aria-invalid")).toBe("true");
  });

  it("marks the active section with aria-current=step", () => {
    const { sections } = buildSections();
    const { container } = render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ a: { isActive: true } }}
      />,
    );
    const activeStep = container.querySelector(
      ".section-progress-step--active",
    );
    expect(activeStep).not.toBeNull();
    expect(activeStep.getAttribute("aria-current")).toBe("step");
  });

  it("invokes onSectionClick with the section id when clicked", () => {
    const { sections } = buildSections();
    const onClick = vi.fn();
    render(
      <SectionProgress
        sections={sections}
        sectionStatus={{}}
        onSectionClick={onClick}
      />,
    );
    fireEvent.click(screen.getByText("Beta"));
    expect(onClick).toHaveBeenCalledWith("b");
  });

  it("invokes onSectionClick on Enter / Space keypress", () => {
    const { sections } = buildSections();
    const onClick = vi.fn();
    render(
      <SectionProgress
        sections={sections}
        sectionStatus={{}}
        onSectionClick={onClick}
      />,
    );
    const buttons = screen.getAllByRole("button");
    fireEvent.keyDown(buttons[0], { key: "Enter" });
    expect(onClick).toHaveBeenCalledWith("a");

    onClick.mockClear();
    fireEvent.keyDown(buttons[1], { key: " " });
    expect(onClick).toHaveBeenCalledWith("b");
  });

  it("calls onSectionInView when an observed section becomes visible", () => {
    const { sections, sectionA } = buildSections();
    const onInView = vi.fn();
    render(
      <SectionProgress
        sections={sections}
        sectionStatus={{}}
        onSectionInView={onInView}
      />,
    );

    expect(observers).toHaveLength(1);
    observers[0].trigger([
      { isIntersecting: true, intersectionRatio: 0.8, target: sectionA },
    ]);
    expect(onInView).toHaveBeenCalledWith("a");
  });

  it("does not re-fire onSectionInView for the same section", () => {
    const { sections, sectionA } = buildSections();
    const onInView = vi.fn();
    render(
      <SectionProgress
        sections={sections}
        sectionStatus={{}}
        onSectionInView={onInView}
      />,
    );

    observers[0].trigger([
      { isIntersecting: true, intersectionRatio: 0.8, target: sectionA },
    ]);
    observers[0].trigger([
      { isIntersecting: true, intersectionRatio: 0.9, target: sectionA },
    ]);
    expect(onInView).toHaveBeenCalledTimes(1);
  });

  it("renders the check icon for completed sections", () => {
    const { sections } = buildSections();
    render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ a: { isValid: true } }}
      />,
    );
    expect(screen.getByTestId("modus-icon-check_circle")).toBeInTheDocument();
  });

  it("does not render the alert icon for invalid sections", () => {
    const { sections } = buildSections();
    render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ b: { isInvalid: true } }}
      />,
    );
    expect(screen.queryByTestId("modus-icon-alert")).not.toBeInTheDocument();
  });

  it("exposes aria-valuenow matching the completion count", () => {
    const { sections } = buildSections();
    const { container } = render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ a: { isValid: true }, b: { isValid: true } }}
      />,
    );
    const progressbar = container.querySelector('[role="progressbar"]');
    expect(progressbar.getAttribute("aria-valuenow")).toBe("2");
    expect(progressbar.getAttribute("aria-valuemax")).toBe("2");
  });

  it("applies inline width fill from sectionProgress on non-valid, non-invalid steps", () => {
    const { sections } = buildSections();
    const { container } = render(
      <SectionProgress
        sections={sections}
        sectionStatus={{}}
        sectionProgress={{ a: 0.42, b: 0 }}
      />,
    );
    const fills = container.querySelectorAll(".section-progress-bar-fill");
    expect(fills[0].style.width).toBe("42%");
    expect(fills[1].style.width).toBe("0%");
  });

  it("clamps sectionProgress values outside [0, 1]", () => {
    const { sections } = buildSections();
    const { container } = render(
      <SectionProgress
        sections={sections}
        sectionStatus={{}}
        sectionProgress={{ a: -0.5, b: 1.7 }}
      />,
    );
    const fills = container.querySelectorAll(".section-progress-bar-fill");
    expect(fills[0].style.width).toBe("0%");
    expect(fills[1].style.width).toBe("100%");
  });

  it("ignores sectionProgress for valid sections (kept at CSS-driven 100% blue)", () => {
    const { sections } = buildSections();
    const { container } = render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ a: { isValid: true } }}
        sectionProgress={{ a: 0.3 }}
      />,
    );
    const validFill = container
      .querySelector(".section-progress-step--valid")
      .querySelector(".section-progress-bar-fill");
    expect(validFill.style.width).toBe("");
  });

  it("ignores sectionProgress for invalid sections (kept at CSS-driven 100% red)", () => {
    const { sections } = buildSections();
    const { container } = render(
      <SectionProgress
        sections={sections}
        sectionStatus={{ b: { isInvalid: true } }}
        sectionProgress={{ b: 0.3 }}
      />,
    );
    const invalidFill = container
      .querySelector(".section-progress-step--invalid")
      .querySelector(".section-progress-bar-fill");
    expect(invalidFill.style.width).toBe("");
  });
});
