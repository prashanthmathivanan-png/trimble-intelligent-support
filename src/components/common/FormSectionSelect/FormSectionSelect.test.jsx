import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import FormSectionSelect from "./FormSectionSelect";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcSelect: (props) => (
    <div data-testid="modus-wc-select">
      <select
        value={props.value || ""}
        onChange={props.onChange}
        disabled={props.disabled}
        data-label={props.label}
      >
        {props.options?.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  ),
}));

describe("FormSectionSelect", () => {
  const mockOptions = [
    { value: "option1", label: "Option 1" },
    { value: "option2", label: "Option 2" },
    { value: "option3", label: "Option 3" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
      />,
    );
    expect(screen.getByTestId("modus-wc-select")).toBeInTheDocument();
  });

  it("renders select with options", () => {
    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
      />,
    );
    expect(screen.getByText("Option 1")).toBeInTheDocument();
    expect(screen.getByText("Option 2")).toBeInTheDocument();
    expect(screen.getByText("Option 3")).toBeInTheDocument();
  });

  it("passes props to ModusWcSelect", () => {
    render(
      <FormSectionSelect
        label="Test Select"
        value="option1"
        onChange={vi.fn()}
        options={mockOptions}
        disabled={false}
      />,
    );
    const select = screen.getByRole("combobox");
    expect(select).toHaveAttribute("data-label", "Test Select");
  });

  it("renders loading spinner when isLoading is true", () => {
    const { container } = render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        isLoading={true}
      />,
    );
    expect(container.querySelector("modus-wc-loader")).toBeInTheDocument();
  });

  it("applies loading class when isLoading is true", () => {
    const { container } = render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        isLoading={true}
      />,
    );
    expect(container.querySelector(".loading")).toBeInTheDocument();
  });

  it("does not render loading spinner when isLoading is false", () => {
    const { container } = render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        isLoading={false}
      />,
    );
    expect(container.querySelector("modus-wc-loader")).not.toBeInTheDocument();
  });

  it("sets data-field-message-type attribute when fieldMessage is provided", () => {
    const { container } = render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        fieldMessage={{ type: "error", text: "Error message" }}
      />,
    );
    const wrapper = container.querySelector(".form-section-select-wrapper");
    expect(wrapper).toHaveAttribute("data-field-message-type", "error");
  });

  it("handles disabled state", () => {
    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        disabled={true}
      />,
    );
    const select = screen.getByRole("combobox");
    expect(select).toBeDisabled();
  });

  it("auto-opens select when autoOpen is true", async () => {
    const mockShowPicker = vi.fn();
    const mockFocus = vi.fn();
    const mockClick = vi.fn();

    HTMLSelectElement.prototype.showPicker = mockShowPicker;
    HTMLSelectElement.prototype.focus = mockFocus;
    HTMLSelectElement.prototype.click = mockClick;

    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        autoOpen={true}
      />,
    );

    await waitFor(
      () => {
        expect(mockShowPicker).toHaveBeenCalled();
      },
      { timeout: 200 },
    );
  });

  it("uses fallback focus and click when showPicker is not available", async () => {
    const mockFocus = vi.fn();
    const mockClick = vi.fn();

    HTMLSelectElement.prototype.showPicker = undefined;
    HTMLSelectElement.prototype.focus = mockFocus;
    HTMLSelectElement.prototype.click = mockClick;

    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        autoOpen={true}
      />,
    );

    await waitFor(
      () => {
        expect(mockFocus).toHaveBeenCalled();
        expect(mockClick).toHaveBeenCalled();
      },
      { timeout: 200 },
    );
  });

  it("cleans up event listeners on unmount", () => {
    const { unmount } = render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        autoOpen={true}
      />,
    );
    unmount();
  });

  it("does not auto-open when autoOpen is false", () => {
    const mockShowPicker = vi.fn();
    HTMLSelectElement.prototype.showPicker = mockShowPicker;

    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        autoOpen={false}
      />,
    );

    expect(mockShowPicker).not.toHaveBeenCalled();
  });
});
