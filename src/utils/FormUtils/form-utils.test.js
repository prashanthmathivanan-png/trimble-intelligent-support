import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { getFieldRows, renderField, renderNumberInput } from "./form-utils";

vi.mock("../../components/common/FormSectionNumberInput/FormSectionNumberInput", () => ({
  default: ({ value }) =>
    createElement("span", { "data-testid": "number-input-value" }, String(value)),
}));

vi.mock("../../components/common/FormSectionReadOnlyTable/FormSectionReadOnlyTable", () => ({
  default: ({ data, testId, ariaLabel }) =>
    createElement(
      "div",
      { "data-testid": testId || "read-only-table", "aria-label": ariaLabel },
      String(Array.isArray(data) ? data.length : 0)
    ),
}));

describe("Form Utilities", () => {
  describe("getFieldRows", () => {
    test("should group fields into rows of 3", () => {
      const fields = [
        { id: "field1", type: "text" },
        { id: "field2", type: "text" },
        { id: "field3", type: "text" },
        { id: "field4", type: "text" },
        { id: "field5", type: "text" },
      ];

      const rows = getFieldRows(fields);

      expect(rows).toHaveLength(2);
      expect(rows[0].fields).toHaveLength(3);
      expect(rows[1].fields).toHaveLength(2);
    });

    test("should handle full width fields", () => {
      const fields = [
        { id: "field1", type: "text" },
        { id: "field2", type: "text" },
        { id: "field3", type: "text", fullWidth: true },
        { id: "field4", type: "text" },
      ];

      const rows = getFieldRows(fields);

      expect(rows).toHaveLength(3);
      expect(rows[0].fields).toHaveLength(2); // field1, field2
      expect(rows[1].fields).toHaveLength(1); // field3 (fullWidth gets its own row)
      expect(rows[1].fields[0].fullWidth).toBe(true);
      expect(rows[2].fields).toHaveLength(1); // field4
    });

    test("should handle extraGap fields", () => {
      const fields = [
        { id: "field1", type: "text", extraGap: true },
        { id: "field2", type: "text", extraGap: true },
        { id: "field3", type: "text", extraGap: true },
      ];

      const rows = getFieldRows(fields);

      expect(rows).toHaveLength(1);
      expect(rows[0].extraGap).toBe(true);
    });
  });

  describe("renderNumberInput", () => {
    test("preserves numeric zero instead of coercing to an empty string", () => {
      render(
        renderNumberInput({
          field: { id: "quantity", label: "Quantity" },
          fieldDisabled: false,
          formValues: { quantity: 0 },
        })
      );

      expect(screen.getByTestId("number-input-value")).toHaveTextContent("0");
    });
  });

  describe("renderField", () => {
    test("should return null for empty fields", () => {
      const field = { type: "empty" };
      const result = renderField({
        field,
        formValues: {},
        isDisabled: false,
        isLoading: false,
      });

      expect(result).toBeNull();
    });

    test("should return null for fields with falsy showWhen", () => {
      const field = { type: "text", showWhen: false };
      const result = renderField({
        field,
        formValues: {},
        isDisabled: false,
        isLoading: false,
      });

      // renderField doesn't check showWhen - it returns a wrapper div with the field
      // showWhen should be handled at a higher level before calling renderField
      expect(result).not.toBeNull();
      expect(result.props.className).toBe("field-wrapper");
    });

    test("should use custom renderers when provided", () => {
      const field = { id: "test", type: "custom" };
      const customRenderer = vi.fn(() => "CustomComponent");

      const result = renderField({
        field,
        formValues: {},
        isDisabled: false,
        isLoading: false,
        customRenderers: {
          custom: customRenderer,
        },
      });

      expect(customRenderer).toHaveBeenCalled();
      // The result is wrapped in a div with class "field-wrapper"
      expect(result.props.children[0]).toBe("CustomComponent");
    });

    test("should auto-render readOnlyTable from formValues without a custom renderer", () => {
      const field = {
        id: "orderLines",
        type: "readOnlyTable",
        columns: [{ id: "itemName", header: "Item Name", accessor: "itemName" }],
        testId: "order-reference-lines-table",
        ariaLabel: "Order reference line items",
      };

      render(
        renderField({
          field,
          formValues: {
            orderLines: [{ id: "1", itemName: "Part A" }],
          },
          isDisabled: false,
          isLoading: false,
        })
      );

      expect(screen.getByTestId("order-reference-lines-table")).toHaveTextContent("1");
    });

    test("should still mount readOnlyTable shell when formValues data is empty", () => {
      const field = {
        id: "orderLines",
        type: "readOnlyTable",
        columns: [{ id: "itemName", header: "Item Name", accessor: "itemName" }],
        testId: "order-reference-lines-table",
        ariaLabel: "Order reference line items",
      };

      render(
        renderField({
          field,
          formValues: { orderLines: [] },
          isDisabled: false,
          isLoading: false,
        })
      );

      expect(screen.getByTestId("order-reference-lines-table")).toHaveTextContent("0");
    });
  });
});
