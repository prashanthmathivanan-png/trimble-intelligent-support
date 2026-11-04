import { render, screen } from "@testing-library/react";
import FormSectionTextArea from "./FormSectionTextArea";
import { vi } from "vitest";

// Mock the ModusWcTextarea component since it is a web component
vi.mock("@trimble-oss/moduswebcomponents-react", () => {
  return {
    ModusWcTextarea: vi.fn(({ fieldMessage: _fieldMessage, children, ...props }) => (
      <div data-testid="modus-wc-textarea" {...props}>
        {children}
      </div>
    )),
  };
});

describe("FormSectionTextArea", { timeout: 15000 }, () => {
  test("renders textarea element correctly", () => {
    render(<FormSectionTextArea placeholder="Enter description" />);

    // Use data-testid to find the component
    const textareaElement = screen.getByTestId("modus-wc-textarea");
    expect(textareaElement).toBeInTheDocument();
    expect(textareaElement).toHaveAttribute("placeholder", "Enter description");
  });

  test("passes props to ModusWcTextarea component", () => {
    const testProps = {
      placeholder: "Test placeholder",
      rows: 5,
      maxlength: 200,
      label: "Test Label",
      disabled: true,
    };

    render(<FormSectionTextArea {...testProps} />);

    const textareaElement = screen.getByTestId("modus-wc-textarea");
    expect(textareaElement).toBeInTheDocument();
    expect(textareaElement).toHaveAttribute("placeholder", "Test placeholder");
    expect(textareaElement).toHaveAttribute("rows", "5");
    expect(textareaElement).toHaveAttribute("maxlength", "200");
    expect(textareaElement).toHaveAttribute("label", "Test Label");
    expect(textareaElement).toHaveAttribute("disabled", ""); // Boolean attributes just need to exist
  });

  test("renders with correct wrapper class", () => {
    render(<FormSectionTextArea />);

    // Use a more reliable method to find wrapper
    const wrapperElement = screen.getByTestId("modus-wc-textarea").parentElement;
    expect(wrapperElement).toHaveClass("form-section-textarea-wrapper");
  });
});
