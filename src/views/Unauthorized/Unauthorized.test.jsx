import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import React from "react";
import Unauthorized from "./Unauthorized";

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock Modus web components
vi.mock("@trimble-oss/moduswebcomponents-react", () => ({
  ModusWcTypography: vi.fn((props) => (
    <div data-testid="modus-wc-typography" {...props}>
      {props.children}
    </div>
  )),
  ModusWcButton: vi.fn((props) => (
    <button data-testid="modus-wc-button" {...props} onClick={props.onClick}>
      {props.children}
    </button>
  )),
}));

describe("Unauthorized", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(
      <MemoryRouter>
        <Unauthorized />
      </MemoryRouter>,
    );
    expect(screen.getByText("You are not authorised!")).toBeInTheDocument();
  });

  it("displays the unauthorized message", () => {
    render(
      <MemoryRouter>
        <Unauthorized />
      </MemoryRouter>,
    );
    expect(screen.getByText("You are not authorised!")).toBeInTheDocument();
    expect(
      screen.getByText(
        "It seems like you don't have permission to use this portal.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Please sign in with a different account."),
    ).toBeInTheDocument();
  });

  it("displays the alert icon", () => {
    const { container } = render(
      <MemoryRouter>
        <Unauthorized />
      </MemoryRouter>,
    );
    const svg = container.querySelector("svg.mi-alert");
    expect(svg).toBeInTheDocument();
  });

  it("displays the continue logout button", () => {
    render(
      <MemoryRouter>
        <Unauthorized />
      </MemoryRouter>,
    );
    expect(screen.getByText("Continue Logout")).toBeInTheDocument();
  });

  it("navigates to logout page when continue logout button is clicked", () => {
    render(
      <MemoryRouter>
        <Unauthorized />
      </MemoryRouter>,
    );
    const button = screen.getByText("Continue Logout");
    fireEvent.click(button);
    expect(mockNavigate).toHaveBeenCalledWith("/logout");
  });

  it("applies correct CSS classes", () => {
    const { container } = render(
      <MemoryRouter>
        <Unauthorized />
      </MemoryRouter>,
    );
    expect(
      container.querySelector(".unauthorized-container"),
    ).toBeInTheDocument();
  });

  it("renders ModusWcTypography components with correct props", () => {
    render(
      <MemoryRouter>
        <Unauthorized />
      </MemoryRouter>,
    );
    const typographyElements = screen.getAllByTestId("modus-wc-typography");
    expect(typographyElements).toHaveLength(3);
  });

  it("renders ModusWcButton with correct variant", () => {
    render(
      <MemoryRouter>
        <Unauthorized />
      </MemoryRouter>,
    );
    const button = screen.getByTestId("modus-wc-button");
    expect(button).toHaveAttribute("variant", "borderless");
    expect(button).toHaveClass("unauthorized-button");
  });
});
