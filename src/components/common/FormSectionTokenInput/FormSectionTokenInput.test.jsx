import { fireEvent, render, screen } from "@testing-library/react";
import FormSectionTokenInput from "./FormSectionTokenInput";

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTextInput: ({
    id,
    name,
    disabled,
    value,
    placeholder,
    onInput,
    onKeyDown,
    onBlur,
    ...rest
  }) => (
    <input
      data-testid="token-input"
      id={id}
      name={name}
      disabled={disabled}
      value={value}
      placeholder={placeholder}
      onInput={onInput}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      {...rest}
    />
  ),
  ModusWcChip: ({ label, onChipRemove }) => (
    <button type="button" data-testid={`chip-${label}`} onClick={() => onChipRemove?.()}>
      {label}
    </button>
  ),
}));

describe("FormSectionTokenInput", () => {
  const baseField = {
    id: "tokens",
    label: "Serial Numbers",
    required: true,
    placeholder: "Type value",
    onInput: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders label and required indicator", () => {
    render(
      <FormSectionTokenInput field={baseField} fieldDisabled={false} formValues={{ tokens: [] }} />
    );

    expect(screen.getByText("Serial Numbers")).toBeInTheDocument();
    expect(screen.getByText("*")).toBeInTheDocument();
    expect(screen.getByTestId("token-input")).toHaveAttribute("placeholder", "Type value");
  });

  it("creates a chip when Enter is pressed", () => {
    render(
      <FormSectionTokenInput field={baseField} fieldDisabled={false} formValues={{ tokens: [] }} />
    );

    const input = screen.getByTestId("token-input");
    fireEvent.input(input, { target: { value: "SN-001" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(baseField.onInput).toHaveBeenCalledWith({
      target: { name: "tokens", value: ["SN-001"] },
    });
  });

  it("creates a chip when comma is typed", () => {
    render(
      <FormSectionTokenInput field={baseField} fieldDisabled={false} formValues={{ tokens: [] }} />
    );

    const input = screen.getByTestId("token-input");
    fireEvent.input(input, { target: { value: "SN-002," } });

    expect(baseField.onInput).toHaveBeenCalledWith({
      target: { name: "tokens", value: ["SN-002"] },
    });
  });

  it("removes the last chip when Backspace is pressed on empty input", () => {
    render(
      <FormSectionTokenInput
        field={baseField}
        fieldDisabled={false}
        formValues={{ tokens: ["SN-001", "SN-002"] }}
      />
    );

    const input = screen.getByTestId("token-input");
    fireEvent.keyDown(input, { key: "Backspace" });

    expect(baseField.onInput).toHaveBeenCalledWith({
      target: { name: "tokens", value: ["SN-001"] },
    });
  });

  it("removes a chip when chip remove is triggered", () => {
    render(
      <FormSectionTokenInput
        field={baseField}
        fieldDisabled={false}
        formValues={{ tokens: ["SN-001", "SN-002"] }}
      />
    );

    fireEvent.click(screen.getByTestId("chip-SN-002"));

    expect(baseField.onInput).toHaveBeenCalledWith({
      target: { name: "tokens", value: ["SN-001"] },
    });
  });
});
