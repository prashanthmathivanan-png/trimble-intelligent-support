import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import HomePage from "./HomePage";
import { BrowserRouter } from "react-router-dom";
import { NotificationProvider } from "../../providers/NotificationProvider";

describe("HomePage Component", () => {
  beforeEach(() => {
    // No mocks to clear
  });

  it("should render the HomePage with Navbar, HeroBanner, and CasesTable", () => {
    render(
      <BrowserRouter>
        <NotificationProvider>
          <HomePage />
        </NotificationProvider>
      </BrowserRouter>
    );

    // Check for actual component content
    // Navbar: check for the custom element rendered by Navbar
    expect(screen.getByTestId("modus-wc-navbar")).toBeInTheDocument();

    // HeroBanner: check for the hero title test ids
    expect(screen.getByTestId("hero-title-greeting")).toBeInTheDocument();
    expect(screen.getByTestId("hero-title-question")).toBeInTheDocument();

    // CasesTable: check for the cases table container
    const casesTableContainer = document.querySelector(".cases-table-container");
    expect(casesTableContainer).toBeInTheDocument();
  });
});
