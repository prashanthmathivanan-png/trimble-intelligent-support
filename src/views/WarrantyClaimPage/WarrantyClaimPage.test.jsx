import { render, screen, act, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import WarrantyClaimPage from "./WarrantyClaimPage";
import { useMachine } from "@xstate/react";
import { warrantyClaimMachine } from "./machines/warrantyClaimMachine";
import { vi } from "vitest";

// Mock dependencies
vi.mock("@xstate/react", () => ({
  useMachine: vi.fn(),
}));

vi.mock("./machines/warrantyClaimMachine", () => ({
  warrantyClaimMachine: {},
}));

vi.mock("../../components/common/Navbar/Navbar", () => ({
  default: () => <div data-testid="navbar">Navbar</div>,
}));

vi.mock("./components/ProductInformation/ProductInformation", () => ({
  default: ({ stepNumber, isLast }) => (
    <div data-testid={`product-info-${stepNumber}`}>
      Product Information {isLast ? "(Last)" : ""}
    </div>
  ),
}));

vi.mock("./components/ProblemDescription/ProblemDescription", () => ({
  default: ({ stepNumber }) => (
    <div data-testid={`problem-description-${stepNumber}`}>
      Problem Description
    </div>
  ),
}));

vi.mock("./components/Requestor/Requestor", () => ({
  default: ({ stepNumber }) => (
    <div data-testid={`requestor-${stepNumber}`}>Requestor</div>
  ),
}));

vi.mock("./components/Customer/Customer", () => ({
  default: ({ stepNumber }) => (
    <div data-testid={`customer-${stepNumber}`}>Customer</div>
  ),
}));

vi.mock("./components/Expenses/Expenses", () => ({
  default: ({ stepNumber, isLast }) => (
    <div data-testid={`expenses-${stepNumber}`}>
      Expenses {isLast ? "(Last)" : ""}
    </div>
  ),
}));

vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: ({ children, ...props }) => (
    <div data-testid="typography" {...props}>
      {children}
    </div>
  ),
  ModusWcCollapse: ({ children, options, expanded, ref }) => (
    <div
      data-testid="modus-collapse"
      data-title={options?.title}
      data-expanded={expanded ? "true" : "false"}
    >
      {children}
    </div>
  ),
  ModusWcAutocomplete: ({ children, ref, ...props }) => (
    <div data-testid="modus-autocomplete" {...props}>
      {children}
    </div>
  ),
  ModusWcIcon: ({ name, size, ...props }) => (
    <div
      data-testid="modus-icon"
      data-icon={name}
      data-size={size}
      {...props}
    />
  ),
  ModusWcStepper: ({ ...props }) => (
    <div data-testid="modus-stepper" {...props} />
  ),
  ModusWcNavbar: ({ children, ...props }) => (
    <div data-testid="modus-navbar" {...props}>
      {children}
    </div>
  ),
  ModusWcSlider: ({ children, ...props }) => (
    <div data-testid="modus-slider" {...props}>
      {children}
    </div>
  ),
  ModusWcSelect: ({ ...props }) => (
    <div data-testid="modus-select" {...props} />
  ),
  ModusWcTextarea: ({ ...props }) => (
    <div data-testid="modus-textarea" {...props} />
  ),
  ModusWcTextInput: ({ ...props }) => (
    <div data-testid="modus-textinput" {...props} />
  ),
  ModusWcButton: ({ children, ...props }) => (
    <button data-testid="modus-button" {...props}>
      {children}
    </button>
  ),
  ModusWcTable: ({ id, columns, data, ...props }) => (
    <div data-testid="modus-table" data-id={id} {...props}>
      <table>
        <thead>
          <tr>
            {columns?.map((col, idx) => (
              <th key={idx}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data?.map((row, idx) => (
            <tr key={idx}>
              {columns?.map((col, colIdx) => (
                <td key={colIdx}>{row[col.accessor]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
}));

describe("WarrantyClaimPage", () => {
  // jsdom doesn't ship an IntersectionObserver. SectionProgress instantiates
  // one, so provide a no-op stand-in for the duration of these tests.
  let originalIO;
  beforeAll(() => {
    originalIO = window.IntersectionObserver;
    class NoopIntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    window.IntersectionObserver = NoopIntersectionObserver;
  });
  afterAll(() => {
    window.IntersectionObserver = originalIO;
  });

  beforeEach(() => {
    // Mock the state machine implementation
    useMachine.mockReturnValue([
      {
        context: {
          sectionStatus: {
            productInformation: {
              isValid: false,
              isActive: true,
              isDisabled: false,
              isInvalid: false,
            },
            problemDescription: {
              isValid: false,
              isActive: false,
              isDisabled: true,
              isInvalid: false,
            },
            expenses: {
              isValid: false,
              isActive: false,
              isDisabled: true,
              isInvalid: false,
            },
          },
        },
      },
      vi.fn(), // send function
    ]);
  });

  test("renders the warranty claim page with all components", () => {
    render(
      <MemoryRouter>
        <WarrantyClaimPage />
      </MemoryRouter>,
    );

    // Check for navbar
    expect(screen.getByTestId("navbar")).toBeInTheDocument();

    // Check for header
    expect(screen.getByText("Let's get started")).toBeInTheDocument();

    // Check for form sections
    expect(screen.getByTestId("product-info-1")).toBeInTheDocument();
    expect(screen.getByTestId("problem-description-2")).toBeInTheDocument();
    expect(screen.getByTestId("requestor-3")).toBeInTheDocument();
    expect(screen.getByTestId("customer-4")).toBeInTheDocument();
    expect(screen.getByTestId("expenses-5")).toBeInTheDocument();
  });

  test("initializes with the state machine", () => {
    render(
      <MemoryRouter>
        <WarrantyClaimPage />
      </MemoryRouter>,
    );

    expect(useMachine).toHaveBeenCalledWith(warrantyClaimMachine);
  });

  // ---------------------------------------------------------------
  // Scroll-driven progress fill
  //
  // Verifies the wiring between the page's scroll handler and the
  // sticky `SectionProgress` bar.
  //
  // Layout used by these tests:
  //   - Scroll container (`.warrantyclaimpage-container`):
  //       top = 0, height = 200 (= clientHeight)
  //   - Sticky bar (`.warrantyclaimpage-progress-sticky`):
  //       top = 0, height = 60
  //   - 5 sections (`.form-section`), each 200px tall, packed
  //     back-to-back starting at y = 100.
  //   - Total scrollHeight = 1000, so maxScroll = 800.
  //
  // The page's anchor model:
  //   visibleHeight = containerBottom - barBottom = 200 - 60 = 140
  //   anchorY       = barBottom + scrollFraction * visibleHeight
  // So at scroll = 0 → anchor = 60, at maxScroll → anchor = 200.
  // ---------------------------------------------------------------
  describe("scroll-driven progress fill", () => {
    let originalRO;
    beforeAll(() => {
      // Provide a no-op ResizeObserver since jsdom doesn't ship one and
      // the page only feature-detects it.
      originalRO = window.ResizeObserver;
      class NoopResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      window.ResizeObserver = NoopResizeObserver;
    });
    afterAll(() => {
      window.ResizeObserver = originalRO;
    });

    const flushFrame = async () => {
      await act(async () => {
        await new Promise((resolve) =>
          window.requestAnimationFrame(() => resolve()),
        );
      });
    };

    const stubRect = (el, rect) => {
      el.getBoundingClientRect = () => ({
        x: 0,
        y: rect.top,
        left: 0,
        right: 0,
        width: 0,
        bottom: rect.top + rect.height,
        height: rect.height,
        top: rect.top,
        toJSON() {
          return rect;
        },
      });
    };

    const stubScroll = (el, { scrollTop, scrollHeight, clientHeight }) => {
      Object.defineProperty(el, "scrollTop", {
        configurable: true,
        get: () => scrollTop,
      });
      Object.defineProperty(el, "scrollHeight", {
        configurable: true,
        get: () => scrollHeight,
      });
      Object.defineProperty(el, "clientHeight", {
        configurable: true,
        get: () => clientHeight,
      });
    };

    const SECTION_HEIGHT = 200;
    const CLIENT_HEIGHT = 200;
    const layoutSections = (scrollOffset) => {
      const container = document.querySelector(".warrantyclaimpage-container");
      const bar = document.querySelector(".warrantyclaimpage-progress-sticky");
      const sectionEls = document.querySelectorAll(".form-section");

      stubRect(container, { top: 0, height: CLIENT_HEIGHT });
      stubRect(bar, { top: 0, height: 60 });
      stubScroll(container, {
        scrollTop: scrollOffset,
        scrollHeight: 100 + sectionEls.length * SECTION_HEIGHT,
        clientHeight: CLIENT_HEIGHT,
      });

      sectionEls.forEach((node, idx) => {
        const documentTop = 100 + idx * SECTION_HEIGHT;
        stubRect(node, {
          top: documentTop - scrollOffset,
          height: SECTION_HEIGHT,
        });
      });
    };

    test("starts every segment empty before any scroll", async () => {
      const { container } = render(
        <MemoryRouter>
          <WarrantyClaimPage />
        </MemoryRouter>,
      );

      const scrollContainer = container.querySelector(
        ".warrantyclaimpage-container",
      );
      // scrollOffset = 0 → scrollFraction = 0 → anchorY = 60.
      // Section 1 top = 100 → progressedPx = -40 → clamped to 0.
      layoutSections(0);
      fireEvent.scroll(scrollContainer);
      await flushFrame();

      const fills = container.querySelectorAll(".section-progress-bar-fill");
      expect(fills).toHaveLength(5);
      fills.forEach((fill) => expect(fill.style.width).toBe("0%"));
    });

    test("fills every segment to 100% at the bottom of the page", async () => {
      const { container } = render(
        <MemoryRouter>
          <WarrantyClaimPage />
        </MemoryRouter>,
      );

      const scrollContainer = container.querySelector(
        ".warrantyclaimpage-container",
      );
      // scrollHeight=1100, clientHeight=200 → maxScroll = 900.
      // At max scroll, scrollFraction=1 → anchorY = 200 (container bottom).
      // Every section's top is far enough above 200 that progressedPx >=
      // sectionHeight, so all clamp to 100%. This is the user-reported
      // "I'm at the end but the bar isn't full" case.
      layoutSections(900);
      fireEvent.scroll(scrollContainer);
      await flushFrame();

      const fills = container.querySelectorAll(".section-progress-bar-fill");
      fills.forEach((fill) => expect(fill.style.width).toBe("100%"));
    });

    test("empties the segment when the user scrolls back up", async () => {
      const { container } = render(
        <MemoryRouter>
          <WarrantyClaimPage />
        </MemoryRouter>,
      );

      const scrollContainer = container.querySelector(
        ".warrantyclaimpage-container",
      );

      layoutSections(900);
      fireEvent.scroll(scrollContainer);
      await flushFrame();
      let fills = container.querySelectorAll(".section-progress-bar-fill");
      expect(fills[0].style.width).toBe("100%");

      layoutSections(0);
      fireEvent.scroll(scrollContainer);
      await flushFrame();
      fills = container.querySelectorAll(".section-progress-bar-fill");
      expect(fills[0].style.width).toBe("0%");
    });
  });
});
