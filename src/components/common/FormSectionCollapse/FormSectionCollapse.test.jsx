import { render, screen } from "@testing-library/react";
import FormSectionCollapse from "./FormSectionCollapse";
import { vi } from "vitest";

// Mock the ModusWcCollapse component
vi.mock("@trimble-oss/moduswebcomponents-react", () => {
  return {
    ModusWcCollapse: vi.fn(({ children, options, expanded }) => {
      return (
        <div
          data-testid="modus-collapse"
          data-title={options?.title}
          data-expanded={expanded ? "true" : undefined}
        >
          {children}
        </div>
      );
    }),
  };
});

describe("FormSectionCollapse", () => {
  test("renders collapse component with correct title", () => {
    render(
      <FormSectionCollapse title="Section Title">
        <div>Content</div>
      </FormSectionCollapse>,
    );

    const collapseElement = screen.getByTestId("modus-collapse");
    expect(collapseElement).toBeInTheDocument();
    expect(collapseElement).toHaveAttribute("data-title", "Section Title");
  });

  test("renders with expanded attribute set to true by default", () => {
    render(
      <FormSectionCollapse title="Section Title" isExpanded={true}>
        <div>Content</div>
      </FormSectionCollapse>,
    );

    const collapseElement = screen.getByTestId("modus-collapse");
    expect(collapseElement).toHaveAttribute("data-expanded", "true");
  });

  test("renders children in a div with slot='content'", () => {
    render(
      <FormSectionCollapse title="Section Title">
        <div data-testid="child-content">Child Content</div>
      </FormSectionCollapse>,
    );

    const slotContent = document.querySelector("div[slot='content']");
    expect(slotContent).not.toBeNull();

    const childContent = screen.getByTestId("child-content");
    expect(childContent).toBeInTheDocument();
    expect(slotContent).toContainElement(childContent);
  });
});
