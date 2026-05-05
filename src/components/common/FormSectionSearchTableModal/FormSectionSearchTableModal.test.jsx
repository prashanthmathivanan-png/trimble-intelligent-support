import { render, screen } from "@testing-library/react";
import { vi, describe, test, expect } from "vitest";
import FormSectionSearchTableModal from "./FormSectionSearchTableModal";

describe("FormSectionSearchTableModal", () => {
  const mockColumns = [
    { id: "name", header: "Name", accessor: "name" },
    { id: "email", header: "Email", accessor: "email" },
  ];

  const mockData = [
    { id: "1", name: "John Doe", email: "john@example.com" },
    { id: "2", name: "Jane Smith", email: "jane@example.com" },
  ];

  const mockOnSearch = vi.fn();
  const mockOnRowSelect = vi.fn();
  const mockOnClose = vi.fn();

  test("renders the component", () => {
    render(
      <FormSectionSearchTableModal
        modalId="test-modal"
        title="Test Modal"
        isOpen={true}
        onClose={mockOnClose}
        columns={mockColumns}
        data={mockData}
        onSearch={mockOnSearch}
        onRowSelect={mockOnRowSelect}
      />,
    );

    // Check if the modal is rendered
    expect(document.querySelector("modus-wc-modal")).toBeInTheDocument();

    // Check if the title is rendered
    expect(screen.getByText("Test Modal")).toBeInTheDocument();

    // Check if the table is rendered
    expect(document.querySelector("modus-wc-table")).toBeInTheDocument();
  });
});
