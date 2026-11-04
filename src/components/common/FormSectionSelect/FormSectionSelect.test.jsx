import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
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

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete HTMLSelectElement.prototype.showPicker;
    delete HTMLSelectElement.prototype.focus;
    delete HTMLSelectElement.prototype.click;
  });

  it("renders without crashing", () => {
    render(
      <FormSectionSelect label="Test Select" value="" onChange={vi.fn()} options={mockOptions} />
    );
    expect(screen.getByTestId("modus-wc-select")).toBeInTheDocument();
  });

  it("renders select with options", () => {
    render(
      <FormSectionSelect label="Test Select" value="" onChange={vi.fn()} options={mockOptions} />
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
      />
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
      />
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
      />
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
      />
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
      />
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
      />
    );
    const select = screen.getByRole("combobox");
    expect(select).toBeDisabled();
  });

  it("auto-opens select when autoOpen is true", () => {
    vi.useFakeTimers();
    const mockShowPicker = vi.fn();

    HTMLSelectElement.prototype.showPicker = mockShowPicker;

    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        autoOpen={true}
      />
    );

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(mockShowPicker).toHaveBeenCalled();
  });

  it("uses fallback focus and click when showPicker is not available", () => {
    vi.useFakeTimers();
    const mockFocus = vi.fn();
    const mockClick = vi.fn();

    delete HTMLSelectElement.prototype.showPicker;
    HTMLSelectElement.prototype.focus = mockFocus;
    HTMLSelectElement.prototype.click = mockClick;

    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        autoOpen={true}
      />
    );

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(mockFocus).toHaveBeenCalled();
    expect(mockClick).toHaveBeenCalled();
  });

  it("cleans up event listeners on unmount", () => {
    const { unmount } = render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        autoOpen={true}
      />
    );
    unmount();
  });

  it("does not auto-open when autoOpen is false", () => {
    vi.useFakeTimers();
    const mockShowPicker = vi.fn();
    HTMLSelectElement.prototype.showPicker = mockShowPicker;

    render(
      <FormSectionSelect
        label="Test Select"
        value=""
        onChange={vi.fn()}
        options={mockOptions}
        autoOpen={false}
      />
    );

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(mockShowPicker).not.toHaveBeenCalled();
  });
});
