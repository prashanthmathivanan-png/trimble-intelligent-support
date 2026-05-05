import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";
import { MemoryRouter } from "react-router-dom";

describe("App Component", () => {
  beforeEach(() => {
    // No mocks to clear
  });

  it("should render the App without crashing", () => {
    expect(() => {
      render(
        <MemoryRouter initialEntries={["/"]}>
          <App />
        </MemoryRouter>,
      );
    }).not.toThrow();
  });
});
