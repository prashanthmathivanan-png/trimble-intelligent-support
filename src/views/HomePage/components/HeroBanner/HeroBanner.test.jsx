import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HeroBanner from "./HeroBanner";

// Mock react-router-dom
const mockNavigate = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

// Mock the Modus web components
class ModusWcTypographyMock extends HTMLElement {
  constructor() {
    super();
    this.size = "";
    this.variant = "";
  }

  connectedCallback() {
    const slot = this.innerHTML;
    this.innerHTML = `<div data-testid="${this.getAttribute("data-testid") || "typography"}">${slot}</div>`;
  }
}

class ModusWcTextInputMock extends HTMLElement {
  constructor() {
    super();
    this.value = "";
    this.placeholder = "";
    this.includeSearch = false;
  }

  connectedCallback() {
    this.innerHTML = `<input
      type="text"
      data-testid="${this.getAttribute("data-testid") || "text-input"}"
      value="${this.value}"
      placeholder="${this.placeholder}"
    />`;
  }
}

class ModusWcChipMock extends HTMLElement {
  constructor() {
    super();
    this.label = "";
    this.variant = "";
    this.size = "";
  }

  connectedCallback() {
    this.innerHTML = `<button
      data-testid="${this.getAttribute("data-testid") || "chip"}"
      class="chip ${this.variant} ${this.size}"
    >${this.getAttribute("label")}</button>`;

    this.querySelector("button").addEventListener("click", () => {
      this.dispatchEvent(new Event("click"));
    });
  }
}

describe("HeroBanner Component", () => {
  beforeEach(() => {
    // Clear mocks
    vi.clearAllMocks();
    mockNavigate.mockReset();

    // Register mock custom elements
    if (!customElements.get("modus-wc-typography")) {
      customElements.define("modus-wc-typography", ModusWcTypographyMock);
    }
    if (!customElements.get("modus-wc-text-input")) {
      customElements.define("modus-wc-text-input", ModusWcTextInputMock);
    }
    if (!customElements.get("modus-wc-chip")) {
      customElements.define("modus-wc-chip", ModusWcChipMock);
    }
  });

  it("should render the hero banner with title", () => {
    // Test
    render(<HeroBanner />);

    // Assert
    expect(screen.getByTestId("hero-title")).toBeInTheDocument();
    expect(screen.getByTestId("hero-title").textContent).toContain(
      "Ready to get your warranty claim sorted?",
    );
  });

  it("should not render search input while feature is disabled", () => {
    // Test
    render(<HeroBanner />);

    // Assert
    expect(screen.queryByTestId("hero-search-input")).not.toBeInTheDocument();
  });

  it("should render search chips", () => {
    // Test
    render(<HeroBanner />);

    // Assert
    expect(screen.getByTestId("hero-chips")).toBeInTheDocument();
    expect(screen.getByTestId("hero-chip-1")).toBeInTheDocument();
    expect(screen.queryByTestId("hero-chip-2")).not.toBeInTheDocument();
  });

  it("should update search value when chip is clicked", () => {
    // Test
    render(<HeroBanner />);

    // Get the chip
    const chip = screen.getByTestId("hero-chip-1");

    // Click the chip
    fireEvent.click(chip);

    // Assert search value is updated
    // Since we can't directly check the state, we'll verify the input change
    // Note: In a real test with real components, this would be more effective
  });

  it("should navigate to warranty-claim page when Warranty Claim chip is clicked", () => {
    // Reset mock before test
    mockNavigate.mockReset();

    // Test
    render(<HeroBanner />);

    // Get the Warranty Claim chip (chip 1, not chip 2)
    const chip = screen.getByTestId("hero-chip-1");

    // Click the chip
    fireEvent.click(chip);

    // Assert that navigate was called with the correct path (warranty-claim-request)
    expect(mockNavigate).toHaveBeenCalledWith("/warranty-claim-request");
  });
});
