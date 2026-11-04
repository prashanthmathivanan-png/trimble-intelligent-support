import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ReturnAddressPanel from "./ReturnAddressPanel";
import ReturnAddressService from "../../../../../services/RmaServices/returnAddressService";

vi.mock("../../../../../services/RmaServices/returnAddressService", () => ({
  default: {
    getReturnAddresses: vi.fn(),
  },
}));

vi.mock("../../../../../components/common/SplitPanelSearchTable/SplitPanelSearchTable", () => ({
  default: (props) => (
    <div data-testid="split-panel-search-table">
      <div data-testid="panel-id">{props.panelId}</div>
      <div data-testid="title">{props.title}</div>
      <div data-testid="total-items">{props.totalItems}</div>
      <button type="button" onClick={() => props.onSearch("Sunnyvale")}>
        Search Sunnyvale
      </button>
      <button type="button" onClick={() => props.onPageChange(props.currentPage + 1)}>
        Next Page
      </button>
      <button
        type="button"
        onClick={() =>
          props.onRowSelect({
            id: "addr-001",
            recipientName: "Trimble Repair Center",
            data: { addressId: "addr-001", recipientName: "Trimble Repair Center" },
          })
        }
      >
        Select Row
      </button>
    </div>
  ),
}));

describe("ReturnAddressPanel", () => {
  const addresses = [
    {
      addressId: "addr-001",
      recipientName: "Trimble Repair Center",
      addressLine1: "935 Stewart Drive",
      city: "Sunnyvale",
      state: "CA",
      postalCode: "94085",
    },
    {
      addressId: "addr-002",
      recipientName: "Trimble Service Depot",
      addressLine1: "10368 Westmoor Drive",
      city: "Westminster",
      state: "CO",
      postalCode: "80021",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    ReturnAddressService.getReturnAddresses.mockImplementation((accountId, { filter } = {}) => {
      const matching = filter
        ? addresses.filter((address) => address.city.toLowerCase().includes(filter.toLowerCase()))
        : addresses;
      return Promise.resolve({
        data: matching,
        pagination: { total: matching.length, hasNextPage: false, hasPreviousPage: false },
      });
    });
  });

  const renderReturnAddressPanel = (props = {}) =>
    render(
      <ReturnAddressPanel
        accountId="ACC123"
        onClose={vi.fn()}
        onSelect={vi.fn()}
        searchValue=""
        {...props}
      />
    );

  it("renders return address table configuration", async () => {
    renderReturnAddressPanel();

    expect(screen.getByTestId("split-panel-search-table")).toBeInTheDocument();
    expect(screen.getByTestId("panel-id")).toHaveTextContent("return-address-panel");
    expect(screen.getByTestId("title")).toHaveTextContent("Return Address");
    await waitFor(() => expect(ReturnAddressService.getReturnAddresses).toHaveBeenCalledTimes(1));
  });

  it("keeps the fetch callback stable across rerenders for the same account", async () => {
    const { rerender } = renderReturnAddressPanel();

    await waitFor(() => expect(ReturnAddressService.getReturnAddresses).toHaveBeenCalledTimes(1));

    rerender(
      <ReturnAddressPanel accountId="ACC123" onClose={vi.fn()} onSelect={vi.fn()} searchValue="" />
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(ReturnAddressService.getReturnAddresses).toHaveBeenCalledTimes(1);
  });

  it("makes one request for the initial load, search transition, and page transition", async () => {
    const user = userEvent.setup();
    renderReturnAddressPanel();

    await waitFor(() => expect(ReturnAddressService.getReturnAddresses).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("total-items")).toHaveTextContent("2"));

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Search Sunnyvale" }));
    });
    await waitFor(() => expect(ReturnAddressService.getReturnAddresses).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByTestId("total-items")).toHaveTextContent("1"));

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Next Page" }));
    });
    await waitFor(() => expect(ReturnAddressService.getReturnAddresses).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.getByTestId("total-items")).toHaveTextContent("1"));
  });

  it("passes the selected address through onSelect", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderReturnAddressPanel({ onSelect });

    await waitFor(() => expect(ReturnAddressService.getReturnAddresses).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("button", { name: "Select Row" }));

    expect(onSelect).toHaveBeenCalledWith({
      id: "addr-001",
      name: "Trimble Repair Center",
      data: {
        addressId: "addr-001",
        recipientName: "Trimble Repair Center",
      },
    });
  });
});
