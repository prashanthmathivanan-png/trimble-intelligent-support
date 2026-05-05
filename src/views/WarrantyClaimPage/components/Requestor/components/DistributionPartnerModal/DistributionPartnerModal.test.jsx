import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import DistributionPartnerModal from "./DistributionPartnerModal";

describe("DistributionPartnerModal", () => {
  const mockOnClose = vi.fn();
  const mockOnSelect = vi.fn();

  test("renders the component", () => {
    render(
      <DistributionPartnerModal
        isOpen={true}
        onClose={mockOnClose}
        onSelect={mockOnSelect}
      />,
    );

    // Check if the modal title is rendered
    expect(screen.getByText("Distribution Partner")).toBeInTheDocument();
  });
});
